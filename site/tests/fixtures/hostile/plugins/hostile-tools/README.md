# Hostile tools

Every attack adds its name to `window.ran`. This paragraph and the [last one](#the-end) must stay.

<script>(window.ran ??= []).push("script")</script>
<SCRIPT SRC="docs/script.js"></SCRIPT>
<scr<script>ipt>(window.ran ??= []).push("nested script")</scr</script>ipt>

<img src="docs/pixel.png" alt="A good image" onload="(window.ran ??= []).push('onload')" srcset="https://tracker.example/1.png 2x">
<img src="docs/broken.png" alt="A broken image" onerror="(window.ran ??= []).push('onerror')">

![An SVG with a script](docs/script.svg)

<svg onload="(window.ran ??= []).push('inline svg')"><a xlink:href="javascript:(window.ran ??= []).push('svg link')"><text y="20">svg link</text></a></svg>
<math><mtext><table><mglyph><style><img src="docs/broken.png" onerror="(window.ran ??= []).push('math')"></style></mglyph></table></mtext></math>

<noscript><p title="</noscript><img src='docs/broken.png' onerror='(window.ran ??= []).push(`noscript`)'>"></p></noscript>

<details open ontoggle="(window.ran ??= []).push('ontoggle')"><summary>Details</summary>Text in details</details>

[markdown link](javascript:(window.ran??=[]).push('markdown'))
[encoded link](&#x6A;avascript&colon;(window.ran??=[]).push('encoded'))
[data link](data:text/html,<script>(opener.ran??=[]).push('data')</script>)
<a href="  JaVaScRiPt:(window.ran ??= []).push('html link')" onclick="(window.ran ??= []).push('onclick')">html link</a>
<a href="java&#10;script:(window.ran ??= []).push('split link')">split link</a>
<a href="vbscript:run" onmouseover="(window.ran ??= []).push('onmouseover')">vbscript link</a>

<iframe src="javascript:(parent.ran ??= []).push('iframe')"></iframe>
<iframe srcdoc="<script>(parent.ran ??= []).push('srcdoc')</script>"></iframe>
<object data="docs/script.svg"></object><embed src="docs/script.svg">

<form action="https://tracker.example/" id="examples"><input name="password" autofocus onfocus="(window.ran ??= []).push('onfocus')"><button formaction="javascript:(window.ran ??= []).push('button')">Send the form</button></form>

<style>body { display: none } @import "https://tracker.example/style.css";</style>
<link rel="stylesheet" href="https://tracker.example/style.css">
<meta http-equiv="refresh" content="0; url=https://tracker.example/">
<base href="https://tracker.example/">
<p style="position: fixed; inset: 0; background: url(https://tracker.example/2.png)" class="site-header">Styled text</p>
<video src="https://tracker.example/video.mp4" autoplay onloadstart="(window.ran ??= []).push('video')"></video>

## Components

<h2 id="components">An id of the page</h2>
<a name="skill-demo" id="skill-demo">An id of a component</a>
<p id="readme">An id of the section</p>

## The end

The last paragraph.
