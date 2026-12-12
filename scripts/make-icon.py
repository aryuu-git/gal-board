# 生成应用图标：把你的图裁成正方形、加圆角透明遮罩，输出 PNG 和 ICO
#
# 源图是 RGB，没有 alpha。直接当图标会在 Windows 上显示成一个硬边方块，
# 所以这里自己加一层圆角遮罩，让小尺寸下也能看清边缘。
from PIL import Image, ImageDraw

SRC = r"C:\Users\aryuu\Pictures\Camera Roll\b_4cead10fb5ce3d73252abceb5ee30e4a.jpg"
SIZE = 1024

# 圆角半径占边长的比例，跟 Windows 图标的观感对齐
RADIUS_RATIO = 0.22
# 四周留一点透明边，避免图案贴死边界
PADDING_RATIO = 0.04

src = Image.open(SRC).convert("RGB")

# 居中裁成正方形（源图本来就是 640x640，这里是为了将来换图也不出错）
w, h = src.size
side = min(w, h)
left = (w - side) // 2
top = (h - side) // 2
square = src.crop((left, top, left + side, top + side))

# 缩放到目标尺寸
square = square.resize((SIZE, SIZE), Image.LANCZOS)

# 圆角遮罩
mask = Image.new("L", (SIZE, SIZE), 0)
d = ImageDraw.Draw(mask)
pad = int(SIZE * PADDING_RATIO)
radius = int(SIZE * RADIUS_RATIO)
d.rounded_rectangle([pad, pad, SIZE - 1 - pad, SIZE - 1 - pad], radius=radius, fill=255)

icon = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
icon.paste(square, (0, 0), mask)

icon.save("build/icon.png")

# Windows 图标：多尺寸，256 是上限
icon.save(
    "build/icon.ico",
    sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
)
print("build/icon.png", icon.size)
print("build/icon.ico ok")
