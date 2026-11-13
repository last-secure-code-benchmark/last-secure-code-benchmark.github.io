import CodeBlock from "@/components/CodeBlock";
import { LINKS } from "@/lib/links";

const BIBTEX = `@misc{wu2026securecodebenchmarkcode,
  title={Last Secure Code Benchmark: Is the Code You Vibe Secure?},
  author={Tianyi Wu and Chao Ge and Peng Chen and Fengji Zhang and Yongxing Wu and Yuchong Xie and Jian Li and Chaoyuan Peng and Kaikai Zhang and Dong Huang and Mingzhe Du and Yukai Huang and Jiaheng Zhang and Terry Yue Zhuo and See-Kiong Ng},
  year={2026},
  eprint={2610.14766},
  archivePrefix={arXiv},
  primaryClass={cs.CR},
  url={https://arxiv.org/abs/2610.14766}
}`;

/** The same entry with the author list broken over lines, so it reads without scrolling sideways. */
const BIBTEX_SHOWN = BIBTEX.replace(/author=\{([^}]*)\}/, (_, names: string) => {
  const list = names.split(" and ");
  const lines: string[] = [];
  for (let i = 0; i < list.length; i += 4) lines.push(list.slice(i, i + 4).join(" and "));
  return `author={${lines.join(" and\n          ")}}`;
});

/** Authors and affiliations as on the paper. */
const AUTHORS: [string, string][] = [
  ["Tianyi Wu", "1,3"],
  ["Chao Ge", "2"],
  ["Peng Chen", "3"],
  ["Fengji Zhang", "3"],
  ["Yongxing Wu", "2"],
  ["Yuchong Xie", "3"],
  ["Jian Li", "3"],
  ["Chaoyuan Peng", "3"],
  ["Kaikai Zhang", "3"],
  ["Dong Huang", "1"],
  ["Mingzhe Du", "1"],
  ["Yukai Huang", "2"],
  ["Jiaheng Zhang", "1"],
  ["Terry Yue Zhuo", "3,†"],
  ["See-Kiong Ng", "1"],
];
const AFFILIATIONS: [string, string][] = [
  ["1", "National University of Singapore"],
  ["2", "Cloud Safety and Security, Alibaba Cloud, Alibaba Group"],
  ["3", "Qwen Team, Alibaba Token Hub, Alibaba Group"],
  ["†", "Corresponding author"],
];

export default function Citation() {
  return (
    <section id="citation" className="section">
      <div className="wrap">
        <div className="sec-head">
          <div>
            <h2 className="h-section">Citation</h2>
            <p className="sec-sub">If you use this work in your research, please cite the following:</p>
          </div>
        </div>

        <div className="split sec-body">
          <div>
            <CodeBlock copyText={BIBTEX}>{BIBTEX_SHOWN}</CodeBlock>
            <p className="note" style={{ marginTop: "1.1rem", fontSize: "0.95rem" }}>
              For questions or feedback, contact{" "}
              <a href={`mailto:${LINKS.email}`} className="link">
                Tianyi Wu
              </a>
              .
            </p>
          </div>
          <div>
            <p className="label" style={{ marginBottom: "0.8rem" }}>
              Authors
            </p>
            <p className="authors">
              {AUTHORS.map(([name, marks], i) => (
                <span key={name}>
                  {name}
                  <sup>{marks}</sup>
                  {i < AUTHORS.length - 1 ? ", " : ""}
                </span>
              ))}
            </p>
            <p className="affils">
              {AFFILIATIONS.map(([mark, name]) => (
                <span key={mark}>
                  <sup>{mark}</sup>
                  {name}
                </span>
              ))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
