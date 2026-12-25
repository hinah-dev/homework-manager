/** AI に動かせる図のHTMLを書かせるときの決まり */
export const visualRules = (
  threeD: boolean,
) => `- <!doctype html> から </html> までの1ファイルにし、CSSとJavaScriptも中に書く。<title> に短い題名を入れる。
- 外から読み込めるのは cdn.jsdelivr.net のライブラリだけ。ほかのサイト、画像ファイル、APIは使わない。
${
  threeD
    ? `- 3Dには Three.js を使い、次のように読み込む。
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/"}}</script>
<script type="module">import * as THREE from "three"; import { OrbitControls } from "three/addons/controls/OrbitControls.js";</script>
`
    : ""
}- 数式は KaTeX（https://cdn.jsdelivr.net/npm/katex@0.16.47/dist/ の katex.min.css と katex.min.js）で表示する。
- localStorage、Cookie、alert、フォームの送信、別のページへの移動は使わない。
- スマートフォンの縦の画面でも、指で操作でき、横にはみ出さないようにする。
- 文は日本語で、句点は「。」、読点は「，」を使う。白い背景にし、飾りは付けない。
- 図には色を使う。曲線、点、ベクトル、面などの役割ごとに、青 #1d4ed8、赤 #dc2626、緑 #15803d、橙 #ea580c、紫 #7e22ce のような、はっきり違う色を決める。説明の文、数式、スライダーの名前も、それが指すものと同じ色にする。
- 領域や曲面は、線と同じ色を薄く塗る。軸、目盛り、補助線は灰色にする。色だけで区別させず、名前も添える。`;
