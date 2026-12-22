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
- 文は日本語で、句点は「。」、読点は「，」を使う。白い背景に落ち着いた色で、飾りは付けない。`;
