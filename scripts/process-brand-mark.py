from pathlib import Path
from PIL import Image

public = Path(r"D:\GitHub\SangamDrive\web\public")
app = Path(r"D:\GitHub\SangamDrive\web\app")
mark = public / "SangamDrive.png"
backup = public / "SangamDrive.original.png"


def knock_out(src: Path, threshold: int = 28) -> Image.Image:
    img = Image.open(src).convert("RGBA")
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if r <= threshold and g <= threshold and b <= threshold:
                px[x, y] = (0, 0, 0, 0)
    return img


# Prefer latest user file; refresh backup if mark is newer and opaque-heavy
src = mark if mark.exists() else backup
img = knock_out(src, 30)

# Keep a reasonable web size
if max(img.size) > 640:
    img.thumbnail((640, 640), Image.Resampling.LANCZOS)

img.save(mark, "PNG", optimize=True)
print("mark", img.size, mark.stat().st_size)

# Icon set
logo = img
for size, name in [(32, "icon-32.png"), (192, "icon-192.png")]:
    c = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    f = logo.copy()
    f.thumbnail((size, size), Image.Resampling.LANCZOS)
    c.alpha_composite(f, ((size - f.width) // 2, (size - f.height) // 2))
    out = public / name
    c.save(out, "PNG", optimize=True)
    print(name, out.stat().st_size)

# Apple touch on black
side = 180
canvas = Image.new("RGBA", (side, side), (0, 0, 0, 255))
fitted = logo.copy()
fitted.thumbnail((side - 36, side - 36), Image.Resampling.LANCZOS)
canvas.alpha_composite(
    fitted, ((side - fitted.width) // 2, (side - fitted.height) // 2)
)
apple = public / "apple-touch-icon.png"
canvas.convert("RGB").save(apple, "PNG", optimize=True)
print("apple", apple.stat().st_size)

# Replace Next.js default favicon.ico (this is what browsers cache aggressively)
ico_sizes = []
for s in (16, 32, 48):
    layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    f = logo.copy()
    f.thumbnail((s, s), Image.Resampling.LANCZOS)
    layer.alpha_composite(f, ((s - f.width) // 2, (s - f.height) // 2))
    ico_sizes.append(layer)
favicon = app / "favicon.ico"
ico_sizes[0].save(
    favicon,
    format="ICO",
    sizes=[(16, 16), (32, 32), (48, 48)],
    append_images=ico_sizes[1:],
)
print("favicon.ico", favicon.stat().st_size)

# Wordmark: knock black if present
word = public / "sangamdrive-wordmark.png"
if word.exists():
    wimg = knock_out(word, 30)
    # Don't overshrink wide wordmark
    if wimg.height > 256:
        ratio = 256 / wimg.height
        wimg = wimg.resize(
            (max(1, int(wimg.width * ratio)), 256), Image.Resampling.LANCZOS
        )
    wimg.save(word, "PNG", optimize=True)
    print("wordmark", wimg.size, word.stat().st_size)
