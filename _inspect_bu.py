import aha_browser_use as bu
import inspect

print("cdp type:", type(bu.cdp))
print("cdp dir:", [x for x in dir(bu.cdp) if not x.startswith("_")])
try:
    print("cdp sig:", inspect.signature(bu.cdp))
except Exception as e:
    print("cdp sig err:", e)
for name in dir(bu.cdp):
    if name.startswith("_"):
        continue
    try:
        obj = getattr(bu.cdp, name)
        print(name, type(obj), inspect.signature(obj) if callable(obj) else "")
    except Exception as e:
        print(name, "err", e)
