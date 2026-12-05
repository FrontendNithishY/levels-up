import math

COS = math.cos(math.radians(30))
SIN = 0.5
OX = 210
OY = 540

def p(x, y, z):
    return (OX + (x - y) * COS, OY + (x + y) * SIN - z)

def pts(coords):
    return " ".join(f"{p(*c)[0]:.1f},{p(*c)[1]:.1f}" for c in coords)

parts = []
HATCH = "url(#hatch)"

def slab(i):
    x0 = i * 36
    y0 = 0
    z0 = i * 52
    w = 140
    d = 140
    h = 16
    top = z0 + h
    # columns down to the slab below
    if i > 0:
        for cx, cy in ((x0 + 12, y0 + 12), (x0 + w - 12, y0 + 12)):
            a = p(cx, cy, z0 - 52)
            b = p(cx, cy, z0)
            parts.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="#8C7659" stroke-width="5" stroke-linecap="round"/>')
            parts.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="#5A4A36" stroke-width="1.2" stroke-linecap="round"/>')
    # side faces
    left = [(x0, y0 + d, top), (x0 + w, y0 + d, top), (x0 + w, y0 + d, z0), (x0, y0 + d, z0)]
    right = [(x0 + w, y0, top), (x0 + w, y0 + d, top), (x0 + w, y0 + d, z0), (x0 + w, y0, z0)]
    topf = [(x0, y0, top), (x0 + w, y0, top), (x0 + w, y0 + d, top), (x0, y0 + d, top)]
    parts.append(f'<polygon points="{pts(left)}" fill="#B79E7C" stroke="#3E362C" stroke-width="1.2" stroke-linejoin="round"/>')
    parts.append(f'<polygon points="{pts(left)}" fill="{HATCH}"/>')
    parts.append(f'<polygon points="{pts(right)}" fill="#C9B492" stroke="#3E362C" stroke-width="1.2" stroke-linejoin="round"/>')
    parts.append(f'<polygon points="{pts(topf)}" fill="#DCCBAE" stroke="#3E362C" stroke-width="1.2" stroke-linejoin="round"/>')
    # a thin inlay line on the top face, like a cut line
    a = p(x0 + 14, y0 + 14, top)
    b = p(x0 + w - 14, y0 + 14, top)
    c = p(x0 + w - 14, y0 + d - 14, top)
    parts.append(f'<polyline points="{a[0]:.1f},{a[1]:.1f} {b[0]:.1f},{b[1]:.1f} {c[0]:.1f},{c[1]:.1f}" fill="none" stroke="#6B5A44" stroke-width="0.8" opacity="0.55"/>')
    return (x0 + w, y0 + d, top)

knots = []
for i in range(8):
    knots.append(slab(i))

# red thread through the front-top corners
thread = " ".join(f"{p(*k)[0]:.1f},{p(*k)[1]:.1f}" for k in knots)
parts.append(f'<polyline points="{thread}" fill="none" stroke="#B23B2A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>')
for k in knots:
    s = p(*k)
    parts.append(f'<circle cx="{s[0]:.1f}" cy="{s[1]:.1f}" r="3.6" fill="#F4EFE6" stroke="#B23B2A" stroke-width="2"/>')

# scale figure at the base
fx, fy = p(-26, 128, 0)
parts.append(f'<g stroke="#3E362C" stroke-width="1.6" stroke-linecap="round" fill="none">')
parts.append(f'<circle cx="{fx:.1f}" cy="{fy-30:.1f}" r="5"/>')
parts.append(f'<line x1="{fx:.1f}" y1="{fy-25:.1f}" x2="{fx:.1f}" y2="{fy-9:.1f}"/>')
parts.append(f'<line x1="{fx:.1f}" y1="{fy-20:.1f}" x2="{fx-7:.1f}" y2="{fy-13:.1f}"/>')
parts.append(f'<line x1="{fx:.1f}" y1="{fy-20:.1f}" x2="{fx+7:.1f}" y2="{fy-14:.1f}"/>')
parts.append(f'<line x1="{fx:.1f}" y1="{fy-9:.1f}" x2="{fx-6:.1f}" y2="{fy:.1f}"/>')
parts.append(f'<line x1="{fx:.1f}" y1="{fy-9:.1f}" x2="{fx+6:.1f}" y2="{fy:.1f}"/>')
parts.append('</g>')

# ground shadow
gx, gy = p(150, 70, 0)
parts.append(f'<ellipse cx="{gx:.1f}" cy="{gy+8:.1f}" rx="250" ry="54" fill="#3E362C" opacity="0.10" filter="url(#soft)"/>')

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 255 560 485" role="img" aria-label="Axonometric basswood model of an eight-step structure, with a red thread running across the top edges.">
<defs>
  <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#5A4B3A" stroke-width="0.9" opacity="0.36"/></pattern>
</defs>
{chr(10).join(parts)}
</svg>
'''

open("assets/model.svg", "w", encoding="utf-8").write(svg)
print("wrote assets/model.svg", len(svg), "bytes")
print("bounds sample", p(0,140,0), p(392,0,380))
