# Draws Sarry's app icons from the logo (the S as a price tag).
# Run it from the project folder:   python scripts/make-icons.py
# It writes the PNG files that app.json points to, in assets/images/.
# Needs Pillow (pip install pillow) and Windows' "Segoe UI Black" font.
#
# Same design as src/components/Logo.tsx:
#   a price tag with a pointed left end, a punched hole, a yellow string,
#   and a big S on it.

from PIL import Image, ImageDraw, ImageFont

GREEN = (27, 127, 75, 255)   # colors.green in src/theme.ts (#1b7f4b)
YELLOW = (246, 185, 59, 255)  # colors.yellow (#f6b93b)
WHITE = (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)
FONT = "C:/Windows/Fonts/seguibl.ttf"  # Segoe UI Black

SIZE = 1024  # final size of every icon, in pixels
SCALE = 4    # draw 4× bigger, then shrink: smooth edges (no jaggies)


def draw_tag(draw, cx, cy, height, tag_color, letter_color, hole_color, string=True):
    """A price tag centered at (cx, cy), `height` tall, all in big (SCALE) pixels."""
    body_w = height * 0.80          # the rectangle part
    point_w = height * 0.42         # how far the point sticks out to the left
    total_w = point_w + body_w
    left = cx - total_w / 2
    top = cy - height / 2
    body_left = left + point_w
    radius = height * 0.16

    # The body: a rectangle with ONLY the right corners rounded
    # (corners = top-left, top-right, bottom-right, bottom-left), so it meets the point cleanly
    draw.rounded_rectangle(
        [body_left, top, body_left + body_w, top + height],
        radius=radius,
        fill=tag_color,
        corners=(False, True, True, False),
    )
    # The point: a triangle from the body's left edge to the tip
    draw.polygon(
        [(body_left, top), (left, cy), (body_left, top + height)],
        fill=tag_color,
    )

    # The string: a thick yellow line from the hole, going up and to the left
    hole_x = left + point_w * 0.62
    hole_r = height * 0.075
    if string:
        draw.line(
            [(hole_x, cy), (hole_x - height * 0.42, cy - height * 0.42)],
            fill=YELLOW,
            width=int(height * 0.06),
        )
    # The punched hole
    draw.ellipse(
        [hole_x - hole_r, cy - hole_r, hole_x + hole_r, cy + hole_r],
        fill=hole_color,
    )

    # The S, centered on the body
    font = ImageFont.truetype(FONT, int(height * 0.78))
    s_center_x = body_left + body_w * 0.47
    draw.text((s_center_x, cy), "S", font=font, fill=letter_color, anchor="mm")


def make(path, background, tag_color, letter_color, hole_color, tag_height, string=True):
    big = SIZE * SCALE
    image = Image.new("RGBA", (big, big), background)
    draw = ImageDraw.Draw(image)
    draw_tag(draw, big / 2, big / 2, tag_height * big, tag_color, letter_color, hole_color, string)
    image = image.resize((SIZE, SIZE), Image.LANCZOS)  # shrink = smooth edges
    image.save(path)
    print("wrote", path)


# The normal icon: white tag, green S, on green
make("assets/images/icon.png", GREEN, WHITE, GREEN, GREEN, 0.50)

# Android "adaptive icon": the phone cuts it into a circle/squircle, so the
# drawing must stay inside the middle ~60% (smaller tag), on a see-through background
make("assets/images/android-icon-foreground.png", CLEAR, WHITE, GREEN, CLEAR, 0.36)

# The adaptive icon's background: plain green
Image.new("RGBA", (SIZE, SIZE), GREEN).save("assets/images/android-icon-background.png")
print("wrote assets/images/android-icon-background.png")

# Android 13+ "themed icons": one color only (the phone tints it), no string
make("assets/images/android-icon-monochrome.png", CLEAR, WHITE, CLEAR, CLEAR, 0.36, string=False)

# The splash (the picture while the app starts): the tag on see-through,
# shown on a green background (see app.json)
make("assets/images/splash-icon.png", CLEAR, WHITE, GREEN, GREEN, 0.62)
