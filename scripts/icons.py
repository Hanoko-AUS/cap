"""Génère les icônes de Cap (fond sombre, flèche néon)."""
from PIL import Image, ImageDraw, ImageFilter
import pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / "icons"

def icone(taille):
    img = Image.new("RGB", (taille, taille), "#0b0b12")
    lueur = Image.new("RGBA", (taille, taille), (0, 0, 0, 0))
    s = taille / 512
    pts = [(120 * s, 330 * s), (400 * s, 170 * s), (300 * s, 400 * s), (250 * s, 300 * s)]
    d = ImageDraw.Draw(lueur)
    d.polygon(pts, fill=(139, 124, 246, 160))
    lueur = lueur.filter(ImageFilter.GaussianBlur(28 * s))
    img.paste(lueur, (0, 0), lueur)
    ImageDraw.Draw(img).polygon(pts, fill="#b9aefc")
    return img

for t in (192, 512):
    icone(t).save(OUT / f"icon-{t}.png")
