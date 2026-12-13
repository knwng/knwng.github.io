最近因为工作需要，我得用 ThinkPad 和 Windows。离上次用 Windows 笔记本已经很久了。我装了几个工具，重新映射了一些按键，总算把它调到了接近 Mac 的手感。

<!-- more -->

# 在 Windows 上用 Apple 妙控板

## mac-precision-touchpad

[mac-precision-touchpad](https://github.com/imbushuo/mac-precision-touchpad) 可以让 Apple 妙控板在 Windows 上工作。跟着 GitHub 上的说明安装即可，装好就能用。

## 调整触控板手势

Windows 的触控板手势和 macOS 有些差别。到 `设置 → 蓝牙和设备 → 触摸板`，可以按自己的习惯调整。

比如，我习惯用三指滑动切换桌面，就在 `手势和交互 → 三指手势 → 滑动` 里选 `切换桌面并显示桌面`。

# Spotlight 的替代工具

我常用 Spotlight 启动应用，也喜欢用能查看历史的剪贴板。微软开源的 [PowerToys](https://github.com/microsoft/PowerToys) 里有类似 Spotlight 的启动器 PowerToys Run。

从 GitHub 安装后，按 `Alt + Space` 就可以唤出 PowerToys Run。PowerToys 里还有不少其他小工具，可以按需试用。

# 重新映射键盘

ThinkPad 内置键盘、MacBook 键盘和 HHKB 的布局差异不小。想让 ThinkPad 用起来接近 MacBook，重新映射按键很有必要。

可以用 [SharpKeys](https://github.com/randyrants/sharpkeys)、[AutoHotkey](https://www.autohotkey.com/) 或 [PowerToys Keyboard Manager](https://learn.microsoft.com/en-us/windows/powertoys/keyboard-manager)。我会在 HHKB 和 ThinkPad 内置键盘之间切换，最后选了 AutoHotkey。几款工具的区别如下。

## SharpKeys

- 优点
  - 有图形界面，容易上手。
  - 支持多套映射配置。
- 缺点
  - 修改后需要注销或重启才能生效。
  - 只能改映射单个键，无法改映射组合键。

## PowerToys Keyboard Manager

- 优点
  - 有图形界面，容易上手。
  - 可以重映射单键和组合键。
- 缺点
  - 无法为不同键盘分别配置。

## AutoHotkey

- 优点
  - 脚本语法灵活，可以处理更复杂的操作。
  - 修改后可以即时重新加载。
  - 支持多套配置。
- 缺点
  - 要自己写脚本，配置没有图形界面。

### 教程和文档

AutoHotkey 的映射是用脚本写的，需要先熟悉一点语法。官方文档很全，可以从 [AutoHotkey v2 入门教程](https://www.autohotkey.com/docs/v2/Tutorial.htm)和[如何编写热键](https://www.autohotkey.com/docs/v2/howto/WriteHotkeys.htm)开始。下面也贴出我自己的脚本供参考。

### ThinkPad 内置键盘映射

```ahk
#Requires AutoHotkey v2.0

LAlt::LCtrl
LCtrl::LAlt
```

[ThinkPad 键盘映射的更新版本](https://gist.github.com/knwng/9619494c29ae00334270fc87b923e35b)

### HHKB 键盘映射

```ahk
#Requires AutoHotkey v2.0

; Switch between tabs
; Ctrl + Alt + L/R => Ctrl + PgDn/PgUp
^!Right::Send '^{PgDn}'
^!Left::Send '^{PgUp}'

; Jump a word
; Alt + L/R => Ctrl + L/R
!Left::Send '^{Left}'
!Right::Send '^{Right}'

; Delete a word
; Alt + Backspace => Ctrl + Backspace
!Backspace::Send '^{Backspace}'

; Switch between virtual desktops
; Ctrl + L/R => Win + Ctrl + L/R
^Left::Send '#^{Left}'
^Right::Send '#^{Right}'

; CMD/Win => Ctrl
LWin::LCtrl
```

[HHKB 键盘映射的更新版本](https://gist.github.com/knwng/b98b72232e98950eb0f9ef293b4ca55f)

### 把脚本编译成可执行文件

写完脚本后，可以用 AutoHotkey 把它编译成可执行文件。直接运行文件就能应用映射，无需注销或重启。

# 终端和 Shell

## WSL

Windows 11 上的 WSL 已经很成熟，可以按 [Microsoft Learn 的 WSL 安装说明](https://learn.microsoft.com/en-us/windows/wsl/install)配置。

## WezTerm

我用的是跨平台终端 [WezTerm](https://wezfurlong.org/wezterm/index.html)，在 ThinkPad 和 MacBook 上用起来差不多。

配置文件放在 `C:\Users\<username>\.wezterm.lua`，从 WSL 里看是 `/mnt/c/Users/<username>/.wezterm.lua`。这是我当时的配置：

```lua
local wezterm = require 'wezterm'
local act = wezterm.action

local config = {}
if wezterm.config_builder then
  config = wezterm.config_builder()
end

config.color_scheme = 'AdventureTime'

local dimmer = { brightness = 0.1 }

config.term = "xterm-256color"
config.front_end = "WebGpu"
config.webgpu_power_preference = "HighPerformance"

-- scroll bar
config.enable_scroll_bar = true
config.min_scroll_bar_height = "3cell"
config.colors = {
    scrollbar_thumb = "#CCCCCC",
}

-- tab bar
config.enable_tab_bar = true
config.hide_tab_bar_if_only_one_tab = false
config.use_fancy_tab_bar = true
config.tab_max_width = 25
config.show_tab_index_in_tab_bar = true
config.switch_to_last_active_tab_when_closing_tab = true

-- cursor
config.default_cursor_style = "BlinkingBlock"
config.cursor_blink_ease_in = "Constant"
config.cursor_blink_ease_out = "Constant"
config.cursor_blink_rate = 700

-- window
config.window_close_confirmation = "NeverPrompt"
config.window_padding = { left = 0, right = 15, top = 0, bottom = 0 }


-- change config now
config.default_domain = 'WSL:Ubuntu'

config.keys = {
  -- paste from the clipboard
  { key = 'V', mods = 'CTRL', action = act.PasteFrom 'Clipboard' },

  -- paste from the primary selection
  { key = 'V', mods = 'CTRL', action = act.PasteFrom 'PrimarySelection' },

  -- close current tab with Ctrl + w
  {
    key = 'w',
    mods = 'CTRL',
    action = act.CloseCurrentTab { confirm = false },
  },

  -- create new tab with Ctrl + t
  {
    key = 't',
    mods = 'CTRL',
    action = act.SpawnTab 'CurrentPaneDomain',
  },

  -- split current tab into 2 panes horizontally with Ctrl + Shift + Alt + %
  {
    key = '%',
    mods = 'CTRL|SHIFT|ALT',
    action = act.SplitHorizontal { domain = 'CurrentPaneDomain' },
  },

  -- split current tab into 2 panes vertically with Ctrl + Shift + Alt + "
  {
    key = '"',
    mods = 'CTRL|SHIFT|ALT',
    action = act.SplitVertical { domain = 'CurrentPaneDomain' },
  },

  -- navigate between tabs
  { key = '[', mods = 'CTRL', action = act.ActivateTabRelative(-1) },
  { key = ']', mods = 'CTRL', action = act.ActivateTabRelative(1) },

  -- change font size
  { key = '+', mods = 'SHIFT|CTRL', action = act.IncreaseFontSize },
  { key = '_', mods = 'SHIFT|CTRL', action = act.DecreaseFontSize },
}

return config
```

[Windows 上的 WezTerm 配置更新版本](https://gist.github.com/knwng/4e8f58f15cf9f383547d12fb3f178d0e)

## Zsh 和 Oh My Zsh

我的 Shell 用 Zsh 和 Oh My Zsh。下面几行可以加到 `~/.zshrc`，用 Alt 加方向键按词移动光标，用 Alt 加退格键删掉前一个词。

```bash
# jump a word forward/backward with Alt + <-/->
bindkey "^[[1;3C" forward-word
bindkey "^[[1;3D" backward-word

# delete a word with Alt + Backspace
bindkey "^H" backward-kill-word
```

改完后执行 `source ~/.zshrc` 让配置生效。

# 多桌面

macOS 的多桌面很方便。Windows 也有虚拟桌面。我用的是 Windows 11，对 Windows 10 和更早版本的情况不太确定。Windows 上有两处行为让我尤其不习惯。

## 应用可能在多个桌面打开窗口

在 macOS 上，我从另一个桌面点开网页链接，系统会切到已有浏览器的桌面打开链接。在 Windows 上，链接可能在当前桌面另开一个浏览器窗口。这样浏览器窗口就分散在两个桌面了。

## 多桌面加多显示器

如果你用 A、B、C 三个显示器，在 Windows 上切换 A 的桌面，B 和 C 也会一起切换。在 macOS 上，我可以只切换其中一个显示器的桌面。

我不太明白 Windows 为什么这么设计。也许有人希望不同工作场景直接切换整套桌面，比如一套同时摆编辑器、终端和浏览器，另一套摆播放器、笔记和音乐应用。我自己很少需要这样切换。

如果想在切换桌面时让某个窗口一直可见，可以按 `Win + Tab` 打开任务视图，右键点那个窗口，选择 `在所有桌面上显示此窗口`。我觉得这个办法有点别扭，如果你有更好用的做法，欢迎告诉我。

# 其他常用快捷键

1. 锁屏用 `Win + L`。
2. 区域截图用 `Win + Shift + S`，相当于 macOS 的 `Cmd + Shift + 4`。
3. 全屏截图用 `Win + Print Screen`，相当于 macOS 的 `Cmd + Shift + 3`。
4. 在 WSL 中复制和粘贴用 `Ctrl + Shift + C` 和 `Ctrl + Shift + V`。
5. 表情面板用 `Win + .`，相当于 macOS 的 `Cmd + Ctrl + Space`。
6. 切换虚拟桌面用 `Win + Ctrl + 左箭头／右箭头`。

# 最后

等我试到更顺手的工具或改了工作流，会继续更新这篇文章。有人建议我干脆习惯 macOS 和 Windows 各自的工作方式。我还是想看看能把两边调得多接近。
