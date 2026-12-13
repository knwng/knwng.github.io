> 这篇文章的英文版由 ChatGPT-4o 翻译。也可以阅读[最初发布的中文原文](https://zhuanlan.zhihu.com/p/612380673)。

# 简要说明

用 `multiprocessing.Process` 启动子进程并选择 `fork` 作为启动方式时，Python 会在直接调用 `os.fork` 之外做一些额外的工作，例如调用其他对象注册的 fork 后回调。直接用 `os.fork` 不会触发这些回调，在某些情况下就会出错。

<!-- more -->

# 缘起

最近我读了一些 Python 的 `multiprocessing` 实现，才意识到这个模块有不少限制。

以前常听人说，写多进程程序时应该用 `multiprocessing.Process`，尽量别直接调用 `os.fork`。我一直没搞明白原因，因为 Gunicorn 这样的项目也会直接用 [`os.fork` 启动子进程](https://github.com/benoitc/gunicorn/blob/master/gunicorn/arbiter.py#L567)。

我在解决 [一个断言错误](https://stackoverflow.com/questions/37692262/python-multiprocessing-assertionerror-can-only-join-a-child-process) 时有了一点头绪。那个错误只发生在清理阶段，对程序运行本身没有影响。后来休病假时，我翻了翻 CPython 仓库里带有 `expert-multiprocessing` 标签的问题，看到 [一个有趣的例子](https://github.com/python/cpython/issues/101320)。在这里，选哪种方式启动子进程会直接影响程序能不能正常跑。

# 问题

这个问题的作者想做以下几件事：

1. 在主进程创建一个 `Manager`。
2. 在 Manager 进程里建一个 `dict`，得到对应的 `DictProxy`，**并给字典写入初始数据**。
3. 手动序列化 `DictProxy`。
4. Fork 出一个子进程，在子进程里恢复 `DictProxy`。
5. 从两个进程同时访问这个字典。

代码如下：

```python
import os
from multiprocessing.managers import SyncManager

if __name__ == '__main__':
    manager = SyncManager(authkey=b'test')
    manager.start()
    address = manager.address
    d = manager.dict()
    pickled_dict = d.__reduce__()
    pickled_dict[1][-1]["authkey"] = b"test"
    print(pickled_dict)
    for i in range(1000):
        d[i] = i

    child_id = os.fork()

    if child_id != 0:
        # in parent process
        # do something on the proxy object forever
        i = 0
        while True:
            d[i % 1000] = i % 3434
            i += 1
    else:
        # in child process

        # connect to manager process
        child_manager = SyncManager(address=address, authkey=b'test')
        child_manager.connect()

        # rebuild the dictionary proxy
        proxy_obj = pickled_dict[0](*pickled_dict[1])

        # read the proxy object forever
        while True:
            print(list(proxy_obj.values())[:10])
```

运行后会抛出 `_pickle.UnpicklingError: invalid load key, '\x0a'`。

作者还给出了第二段代码。他往 Manager 里注册了一个自定义类，用类方法来读写字典，并在对象内部加锁。这一版能正常运行。乍看，自定义类型和锁似乎是线索，后来才发现它们很容易把人带偏。

```python
import os
from multiprocessing.managers import SyncManager
from threading import RLock

class SyncedDictionary:
    def __init__(self):
        # store the data in the instance
        self.data = {}
        self.lock = RLock()
        print(f"init from {os.getpid()}")

    def add(self, k, v):
        with self.lock:
            self.data[k] = v

    def get_values(self):
        with self.lock:
            return list(self.data.values())

if __name__ == '__main__':
    # custom class

    SyncManager.register("custom", SyncedDictionary)
    manager = SyncManager(authkey=b'test')
    manager.start()
    address = manager.address

    print(f"from main pid {os.getpid()}")
    custom_dict = manager.custom()
    pickled_dict = custom_dict.__reduce__()
    pickled_dict[1][-1]["authkey"] = b"test"
    print(pickled_dict)
    child_id = os.fork()

    if child_id != 0:
        # in parent, do work on the proxy object forever
        i = 0
        while True:
            custom_dict.add(i % 1000, i % 3434)
            i += 1
    else:

        for i in range(3):
            os.fork() # even more child processes...

        print(os.getpid())
        # in children
        # connect to manager process
        child_manager = SyncManager(address=address, authkey=b'test')
        child_manager.connect()

        # rebuild the dictionary proxy
        proxy_obj = pickled_dict[0](*pickled_dict[1])
        # read on the proxy object forever
        while True:
            list(proxy_obj.get_values())[:10]
```

# 背景

## Manager

在 `multiprocessing` 里，可以创建一个 `Manager` 实例。它会启动称为 Manager 的新进程。由它管理的 `dict`、`Array` 等共享对象存放在这个子进程中。

主进程持有的是代理对象。代理通过套接字向 Manager 进程发送请求，由 Manager 进程在实际对象上执行相应的操作。

## 向 Manager 注册类型

标准库已经[注册](https://github.com/python/cpython/blob/14e1506a6d7056c38fbbc0797268dcf783f91243/Lib/multiprocessing/managers.py#L701)了 `dict`、`Array` 等常见类型，也可以给 Manager 注册自己定义的类型。

进一步的说明可参阅 [Python 的 multiprocessing 文档](https://docs.python.org/3/library/multiprocessing.html) 和 [`multiprocessing/managers.py` 源码](https://github.com/python/cpython/blob/main/Lib/multiprocessing/managers.py)。

# 两个进程共用一条连接

调试后，我发现两个进程在同一条通信流上收发数据，导致解码失败。

代理对象靠套接字和 Manager 服务器通信。[这段代码](https://github.com/python/cpython/blob/14e1506a6d7056c38fbbc0797268dcf783f91243/Lib/multiprocessing/managers.py#L802)显示，Proxy 会按线程缓存连接。它第一次调用远端方法时才建立连接，把连接存在本地的 `self._tls`，之后的请求继续复用它。

```python
def _connect(self):
    util.debug('making connection to manager')
    name = process.current_process().name
    if threading.current_thread().name != 'MainThread':
        name += '|' + threading.current_thread().name
    conn = self._Client(self._token.address, authkey=self._authkey)
    dispatch(conn, None, 'accept_connection', (name,))
    self._tls.connection = conn

def _callmethod(self, methodname, args=(), kwds={}):
    '''
    Try to call a method of the referent and return a copy of the result
    '''
    try:
        conn = self._tls.connection
    except AttributeError:
        util.debug('thread %r does not own a connection',
                   threading.current_thread().name)
        self._connect()
        conn = self._tls.connection

    conn.send((self._id, methodname, args, kwds))
    kind, result = conn.recv()
```

[`BaseProxy.__init__`](https://github.com/python/cpython/blob/main/Lib/multiprocessing/managers.py#L761) 也显示，连接缓存是按服务器地址复用的：

```python
def __init__(self, token, serializer, manager=None, authkey=None, exposed=None, incref=True, manager_owned=False):
    with BaseProxy._mutex:
        tls_idset = BaseProxy._address_to_local.get(token.address, None)
        if tls_idset is None:
            tls_idset = util.ForkAwareLocal(), ProcessLocalSet()
            BaseProxy._address_to_local[token.address] = tls_idset
    self._tls = tls_idset[0]
```

`self._tls` 的类型是 `ForkAwareLocal`，继承自 `threading.local`：

```python
class ForkAwareLocal(threading.local):
    def __init__(self):
        register_after_fork(self, lambda obj : obj.__dict__.clear())

    def __reduce__(self):
        return type(self), ()
```

Fork 时，父进程的[线程本地数据也会被复制到子进程](https://stackoverflow.com/questions/60807085/does-data-stored-in-threading-local-get-passed-to-child-processes-started-with-p/60807086#60807086)。如果父进程在 fork 之前已经建立了连接，父子进程就会通过同一个套接字通信，请求和响应可能彼此干扰。

# 为什么 multiprocessing.Process 可以正常运行？

`ForkAwareLocal` 在构造时调用 `register_after_fork`，注册了一个会清空自身属性的回调：

`_run_after_forkers` 会依次执行这些回调：

```python
_afterfork_registry = weakref.WeakValueDictionary()
_afterfork_counter = itertools.count()

def _run_after_forkers():
    items = list(_afterfork_registry.items())
    items.sort()
    for (index, ident, func), obj in items:
        try:
            func(obj)
        except Exception as e:
            info('after forker raised exception %s', e)

def register_after_fork(obj, func):
    _afterfork_registry[(next(_afterfork_counter), id(obj), func)] = obj
```

一旦回调清空了 `ForkAwareLocal` 的属性，子进程就找不到缓存里的旧连接。下一次调用代理时，读取 `self._tls.connection` 会触发 `AttributeError`，于是代理建立一条新的连接，两个进程各用各的套接字。

那么，谁会调用 `_run_after_forkers`？在源码里搜索可见，入口是 `BaseProcess._after_fork`。后者是 `multiprocessing.Process` 所属类继承体系中的方法：

```python
@staticmethod
def _after_fork():
    from . import util
    util._finalizer_registry.clear()
    util._run_after_forkers()
```

相关调用链如下：

- [`multiprocessing.context.Process.start`](https://github.com/python/cpython/blob/main/Lib/multiprocessing/process.py#L110)
- [`multiprocessing.context.BaseProcess.start`](https://github.com/python/cpython/blob/main/Lib/multiprocessing/context.py#L281)
- [`multiprocessing.context.Process._Popen`](https://github.com/python/cpython/blob/main/Lib/multiprocessing/context.py#L224)
- [`multiprocessing.popen_fork.Popen._launch`](https://github.com/python/cpython/blob/main/Lib/multiprocessing/popen_fork.py#L61)
- [`multiprocessing.context.Process._bootstrap`](https://github.com/python/cpython/blob/main/Lib/multiprocessing/process.py#L284)
- [`multiprocessing.context.BaseProcess._after_fork`](https://github.com/python/cpython/blob/main/Lib/multiprocessing/process.py#L338)

用 `multiprocessing.Process` 以 fork 方式启动进程时，这条路径会触发清理回调，子进程就能用自己的连接访问共享字典。

# 解决办法

知道原因后，可以从原问题里的第一个示例出发，用下面几种办法处理。

## 1. 手动重新连接

```python
proxy_obj = pickled_dict[0](*pickled_dict[1])
proxy_obj._connect() # create new conn
```

## 2. 手动调用 fork 后的回调

```python
from multiprocessing.util import _run_after_forkers

pid = os.fork()

if pid == 0:
    # in child
    _run_after_forkers()
```

## 使用 multiprocessing.Process 启动子进程

按 `multiprocessing` 文档里的方法启动即可。代理对象可以直接作为参数传给 `Process`。

# 调试技巧

可以用下面的代码把 `multiprocessing` 的内部日志调到调试级别，无需修改库的源码：

```python
import logging
from multiprocessing.util import log_to_stderr

log_to_stderr(logging.DEBUG)
```

# 补充

回头看第二个能运行的例子，真正的区别在于第一个例子在 fork 前已经给共享字典写了数据，因而提前建立了连接。第二个例子在 fork 前没有写字典。如果也在它 fork 前加上一行赋值，就会出现同样的问题：

```python
for i in range(1000):
    custom_dict.add(i, i)
```

# 结语

Python 的多进程编程有时挺费劲。文档没说清的细节往往要到源码里找，而库为了准确管理共享资源和避免泄漏，又需要在生命周期里做不少额外的工作。
