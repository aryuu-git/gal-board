# 生成应用图标：纸色圆角底 + amber 色「志」字，输出多尺寸 PNG
from PIL import Image, ImageDraw, ImageFont

SIZE = 1024
PAPER = (246, 245, 241, 255)
AMBER = (184, 98, 30, 255)
BORDER = (228, 228, 231, 255)

img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# 圆角矩形底
radius = int(SIZE * 0.22)
d.rounded_rectangle([0, 0, SIZE - 1, SIZE - 1], radius=radius, fill=PAPER, outline=BORDER, width=6)

# 「志」字居中，视觉上略微上移
font = ImageFont.truetype("C:/Windows/Fonts/msyhbd.ttc", int(SIZE * 0.62))
text = "志"
bbox = d.textbbox((0, 0), text, font=font)
tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
x = (SIZE - tw) / 2 - bbox[0]
y = (SIZE - th) / 2 - bbox[1] - int(SIZE * 0.02)
d.text((x, y), text, font=font, fill=AMBER)

img.save("build/icon.png")

# Windows 图标需要 256 以内多尺寸的 ico
img.save(
    "build/icon.ico",
    sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
)
print("build/icon.png", img.size)
print("build/icon.ico ok")
