# Third-party notices

The agent `architecture-reviewer` and the diffs behind the eval cases `checkout-layer-violations` and `harmless-refactoring` were written by Serhii Sydorenko in [`sidor91/dev-digest`](https://github.com/sidor91/dev-digest) (MIT, Copyright (c) 2026 Ivan Lapa). They were taken from `.claude/agents/architecture-reviewer.md` and `evals/agents/architecture-reviewer/` at commit `35cbe276`.

## Changes

- Removed project names, paths, package lists and commands. The agent uses the project's own documents and import check instead.
- The skills come from the plugin `engineering-paved-path`.
- Added severities, the definition of a finding, a fixed report format and the `PASS` or `FAIL` verdict.
- The tools are an explicit list without editing tools.
- Evals: the diffs use neutral modules and come with the files they change. The third diff of the source tests a rule of that project and is not included.

## MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
