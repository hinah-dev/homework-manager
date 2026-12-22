import type { Element } from "hast";
import qrcode from "qrcode-generator";

/** 印刷した紙からも開けるように、リンクをQRコードにする */
export function qrCode(url: string): Element {
  const qr = qrcode(0, "M");
  qr.addData(url);
  qr.make();
  const size = qr.getModuleCount();
  let d = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  }
  return {
    type: "element",
    tagName: "svg",
    properties: { viewBox: `-2 -2 ${size + 4} ${size + 4}`, "shape-rendering": "crispEdges" },
    children: [{ type: "element", tagName: "path", properties: { d }, children: [] }],
  };
}
