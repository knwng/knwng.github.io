最近我遇到一个问题：手头只有一台搭载 M3 的 Mac，却需要参与 Triton 的开发。我试了一阵，发现 Triton 的抽象层设计得很好。如果只做编译器层面的开发，也就是 MLIR 和 LLVM，就算手边没有 GPU，也能编译内核。

代码里已经有现成的做法，但官方文档没有介绍。希望这篇文章能帮遇到同样情况的人省点时间。

<!-- more -->

# 编译为 NVIDIA GPU 目标

```python
import os
import sys
import subprocess
import torch

import triton
import triton.language as tl
from triton.backends.compiler import GPUTarget
from triton.runtime.jit import JITFunction
import triton.compiler as tc

@triton.jit
def kernel(x_ptr, y_ptr, z_ptr, output_ptr, n_elements, BLOCK_SIZE: tl.constexpr):
    pid = tl.program_id(axis=0)
    block_start = pid * BLOCK_SIZE
    offsets = block_start + tl.arange(0, BLOCK_SIZE)
    mask = offsets < n_elements
    x = tl.load(x_ptr + offsets, mask=mask)
    y = tl.load(y_ptr + offsets, mask=mask)
    z = tl.load(z_ptr + offsets, mask=mask)

    output = tl.math.fma(x, y, z)
    tl.store(output_ptr + offsets, output, mask=mask)

src = tc.ASTSource(
    fn=kernel,
    constants={"BLOCK_SIZE": 1024},
    signature="*fp32,*fp32,*fp32,*fp32,i32,constexpr",
)

ret = triton.compile(src, target=GPUTarget("cuda", 80, 32))

for ir in ('ttir', 'ttgir', 'llir', 'ptx'):
    if ir not in ret.asm:
        continue
    print(f'NV IR: {ir}')
    print(ret.asm[ir])
    print('\n')
```

这是标准编译流程的简化版。先拿到 Triton 内核的抽象语法树（AST），再指定目标硬件编译。对于 NVIDIA GPU，可以用 `GPUTarget("cuda", 80, 32)`。其中的计算能力可以按硬件调整。

构造 AST 时，需要明确给出函数签名。签名是一串由逗号分隔的参数类型。这里的 `x_ptr`、`y_ptr` 和 `z_ptr` 都是指向 FP32 数据的指针，所以写成 `*fp32`。`n_elements` 是整数，对应 `i32`，而 `BLOCK_SIZE` 是编译期常量，对应 `constexpr`。

如果使用 FP16，也可以把签名改成 `*fp16,*fp16,*fp16,i32,constexpr`。

编译完成后，可以查看 TTIR、TTGIR、LLIR 和 PTX。

## 查看 SASS 汇编

```python
print(f'NV IR: sass')
BIN_FILENAME = 'a.cubin'
if os.path.exists(BIN_FILENAME):
    os.remove(BIN_FILENAME)
pret = subprocess.run(
    ['ptxas', '-o', BIN_FILENAME, '--gpu-name', 'sm_80', '-'],
    input=ret.asm['ptx'],
    text=True,
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE
)
if pret.returncode != 0:
    print(f'Failed to compile ptx, err: {pret.stderr}')
    sys.exit(-1)

pret = subprocess.run(
    ['nvdisasm', BIN_FILENAME],
    text=True,
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE
)
if pret.returncode == 0:
    print(pret.stdout)
else:
    print(f'Failed to dis cubin, err: {pret.stderr}')
    sys.exit(-1)
```

编译器无法直接反汇编 cubin 文件来得到 SASS。可以像上面这样调用 CUDA 工具链里的 `ptxas` 和 `nvdisasm`。

# 编译为 AMD GPU 目标

```python
import os
import sys
import subprocess
import torch

import triton
import triton.language as tl
from triton.backends.compiler import GPUTarget
from triton.runtime.jit import JITFunction
import triton.compiler as tc

@triton.jit
def kernel(x_ptr, y_ptr, z_ptr, output_ptr, n_elements, BLOCK_SIZE: tl.constexpr):
    pid = tl.program_id(axis=0)
    block_start = pid * BLOCK_SIZE
    offsets = block_start + tl.arange(0, BLOCK_SIZE)
    mask = offsets < n_elements
    x = tl.load(x_ptr + offsets, mask=mask)
    y = tl.load(y_ptr + offsets, mask=mask)
    z = tl.load(z_ptr + offsets, mask=mask)

    output = tl.math.fma(x, y, z)
    tl.store(output_ptr + offsets, output, mask=mask)

src = tc.ASTSource(
    fn=kernel,
    constants={"BLOCK_SIZE": 1024},
    signature="*fp32,*fp32,*fp32,*fp32,i32,constexpr",
)

ret = triton.compile(src, target=GPUTarget("hip", 'gfx942', 32))
for ir in ('ttir', 'ttgir', 'llir', 'amdgcn', 'hsaco'):
    if ir not in ret.asm:
        continue
    print(f'AMD IR: {ir}')
    print(ret.asm[ir])
    print('\n')
```

编译为 AMD GPU 目标的流程类似，这里用的是 `target=GPUTarget("hip", 'gfx942', 32)`。前面的高级中间表示仍然一样，后面生成的底层结果则是 AMDGCN 汇编和 HSACO。
