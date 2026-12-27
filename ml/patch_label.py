p='ml/label.mjs'; s=open(p,encoding='utf-8').read()
s=s.replace("sm = J('order_smoke.json');","sm = J('order_smoke_second.json');")
s=s.replace("for (const [k, y]","set(sm, [151, 155, 164, 182, 185, 194, 209, 217, 233, 238, 239, 242, 245, 250, 251, 252, 253, 254], 0);\nset(sm, [145, 168, 169, 197, 198, 199, 202, 203, 206, 208, 210, 211, 213, 224, 225, 226, 227, 228, 229, 231, 232, 234, 236, 237, 247], 1);\nset(sm, [141, 142, 144, 152, 153, 160, 181, 183, 187, 188, 189, 192, 200, 204, 214, 218, 221, 249], 2);\nfor (const [k, y]",1)
open(p,'w',encoding='utf-8').write(s)
