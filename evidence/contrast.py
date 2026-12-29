"""Contrast samples from style.css and chart.mjs. Pure sRGB, no antialiasing."""
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent / "reference"
source = ((BASE / "style.css").read_text(encoding="utf-8")
          + (BASE / "chart.mjs").read_text(encoding="utf-8")).lower()
pairs = [
    ("Body on card", "172e2b","ffffff",4.5),
    ("Title on page", "172e2b","f6f7f3",4.5),
    ("Caption on page", "536862","f6f7f3",4.5),
    ("Readout label", "536862","f4f7f3",4.5),
    ("Goal tag", "49655c","f2f5f2",4.5),
    ("Annual amount", "114f41","e7f1e7",4.5),
    ("Annual average", "435f53","e7f1e7",4.5),
    ("Rate badge", "095447","cee7d6",4.5),
    ("Scenario button", "ffffff","116859",4.5),
    ("Inactive choice", "4a5b55","e9ede8",4.5),
    ("Current month", "0e6152","dcefe6",4.5),
    ("Axis text", "50635e","ffffff",4.5),
    ("Deficit", "a23623","e7f1e7",4.5),
    ("Links", "116859","f6f7f3",4.5),
    ("Income line", "137b67","ffffff",3),
    ("Expense line", "b55d1a","ffffff",3),
    ("Reserve bar", "18816a","ecf0ec",3),
    ("Education bar", "af621d","ecf0ec",3),
    ("Retirement bar", "457b9d","ecf0ec",3),
    ("Slider", "21836d","e3ebe6",3),
    ("Focus", "2464ae","ffffff",3),
]


def light(hexc):
    def channel(start):
        s = int(hexc[start:start+2], 16)/255
        return s/12.92 if s<=0.04045 else ((s+0.055)/1.055)**2.4
    return 0.2126*channel(0)+0.7152*channel(2)+0.0722*channel(4)


for name,fg,bg,minimum in pairs:
    for c in (fg,bg):
        if "#"+c not in source and not (c=="ffffff" and "#fff" in source):
            raise ValueError("source color missing "+c)
    dark,bright=sorted([light(fg),light(bg)])
    ratio=(bright+.05)/(dark+.05)
    print(f"{name:20} #{fg}/#{bg}  {ratio:.2f}:1  min={minimum}:1")
    if ratio < minimum:
        raise ValueError(name)
print("PASS sampled tokens:",len(pairs))
