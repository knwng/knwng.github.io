# 简要说明

在 AMD GPU 上安装 ROCm 版 PyTorch 时，安装程序会同时装上 `pytorch-triton-rocm`。如果此时再安装独立的 Triton 包，可能会遇到难以排查的版本冲突。

<!-- more -->

根据 [PyTorch 的安装说明](https://pytorch.org/get-started/locally/)，可以用下面的命令为 ROCm 后端安装 PyTorch：

```bash
pip3 install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/rocm6.1
```

安装程序除了安装命令中列出的包，还会装上 `pytorch-triton-rocm`。这个包采用的是 [Triton](https://github.com/triton-lang/triton) 的一个选定版本，所以它在 `site-packages` 中实际安装到的是 `triton/` 目录。

如果再单独安装 Triton，两个包就可能冲突，因为 `pytorch-triton-rocm` 和 `triton` 都会写入同一个 `triton/` 目录。

遇到这种情况，受依赖关系影响，只卸载 `triton` 无法解决问题。需要把 `pytorch-triton-rocm` 和 `triton` 都卸载。

希望这篇文章能帮到遇到同样问题的人。
