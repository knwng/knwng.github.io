{% blockquote %}
这篇文章的英文版由 ChatGPT-4o 翻译。也可以阅读[最初发布的中文原文](https://zhuanlan.zhihu.com/p/343562875)。
{% endblockquote %}

前几天，我在读 [Salesforce] 介绍 TLS 服务器指纹工具 JARM 的文章时，注意到它在构造 TLS ClientHello 消息时用到了一个名为 `choose_grease()` 的函数。我就顺着这个函数查了一下 GREASE 机制。

<!-- more -->

```python
# Randomly choose a grease value
def choose_grease():
    grease_list = [b"\x0a\x0a", b"\x1a\x1a", b"\x2a\x2a", b"\x3a\x3a", b"\x4a\x4a", b"\x5a\x5a", b"\x6a\x6a", b"\x7a\x7a", b"\x8a\x8a", b"\x9a\x9a", b"\xaa\xaa", b"\xba\xba", b"\xca\xca", b"\xda\xda", b"\xea\xea", b"\xfa\xfa"]
    return random.choice(grease_list)
```

# GREASE 是什么？

GREASE 是 Generate Random Extensions And Sustain Extensibility 的缩写，由 [RFC 8701][RFC8701] 正式定义。它用于降低 TLS 协议日后扩展的难度。

在 TLS 握手过程中，客户端先发送一条 ClientHello 消息，列出自己支持的 TLS 版本、密码套件以及一些扩展。服务器处理后，会用 ServerHello 返回选定的密码套件和相关扩展。为了便于将来扩展协议，某些密码套件和扩展字段的取值会留待以后使用。例如，[TLS 1.2][TLSv1.2] 引入了 AEAD 类型的密码套件。

GREASE 同样设定了一批保留值，称为 GREASE 值。这些值在 TLS 中没有实际含义。例如，密码套件和应用层协议协商（ALPN）扩展使用的 GREASE 值包括：

```
{0x0A,0x0A}, {0x1A,0x1A}, {0x2A,0x2A}, {0x3A,0x3A}, {0x4A,0x4A}, {0x5A,0x5A}, {0x6A,0x6A}, {0x7A,0x7A}, {0x8A,0x8A}, {0x9A,0x9A}, {0xAA,0xAA}, {0xBA,0xBA}, {0xCA,0xCA}, {0xDA,0xDA}, {0xEA,0xEA}, {0xFA,0xFA}
```

客户端发送 ClientHello 时，**可以**在 `cipher_suites` 等字段中选用一个或多个 GREASE 值。

> 客户端可以选择一个或多个 GREASE 密码套件值，并在 `cipher_suites` 字段中通告它们。

如果服务器在 ServerHello、Certificate、EncryptedExtensions 等消息的相关字段中协商了 GREASE 值，客户端**必须**让握手失败。

> 客户端必须拒绝服务器协商的 GREASE 值。如果下列任何消息中出现了 GREASE 值，客户端必须让连接失败。

服务器收到含有 GREASE 值的 ClientHello 时，有两点要遵守：

1. **不得**选用这些值继续协商，必须按普通保留值处理。
2. **必须**忽略这些值，尝试使用字段中其余可用的参数。

> 处理 ClientHello 时，服务器必须把 GREASE 值按其他未知值处理，不能协商任何 GREASE 值。服务器必须跳过这些值，并尝试协商剩余参数之一。如果没有剩余参数，协商可能失败。

我觉得这个设计很巧妙，像是某种囚徒困境。每个 TLS 库通常都可能被拿来做客户端或服务器，而通信两端很可能使用不同的库。这就促使不同实现都遵循同一套规则。对于由服务器先发送的参数，RFC 也规定了对应的行为。

# 为什么需要 GREASE？

一个自然的问题是，既然协议要预留一些取值，直接在规范里列出来不就行了吗？

这里考虑的是实际部署。RFC 给出的是标准，各个软件库要把它写成代码。在这一过程中，实现可能偏离规范的意图。TLS 这种大规模部署的基础网络协议一旦遇到这种偏差，后续升级就容易出问题。

以 TLS 为例，如果没有 GREASE，一些库在实现时可能会对当前协议未定义的值直接抛出异常。在当下的环境里它们看起来一切正常，等到 IETF 发布下一版协议、加入新的密码套件时，新旧实现之间就可能无法通信。

GREASE 最初也为版本字段设置了保留值，最终版 RFC 删掉了这个字段：

> 上述分配的值已经不能用作 TLS 或 DTLS [RFC 6347] 版本号。

TLS 1.3 改通过 `supported_versions` 扩展来通告版本，以保持与 TLS 1.2 的兼容。细节可以参阅 [Cloudflare 的文章][blog]。

# 结语

互联网这样大规模的系统很难改变，演进也很慢。基础网络协议的部署和升级就是一个例子。很多协议乍看十分直接，往细处读，还有许多值得琢磨的设计。

[Salesforce]: https://engineering.salesforce.com/easily-identify-malicious-servers-on-the-internet-with-jarm-e095edac525a
[RFC8701]: https://tools.ietf.org/html/rfc8701
[TLSv1.2]: https://tools.ietf.org/html/rfc5246
[blog]: https://blog.cloudflare.com/why-tls-1-3-isnt-in-actual-browsers-yet/
