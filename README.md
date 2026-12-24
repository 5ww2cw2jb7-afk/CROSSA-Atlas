# CROSSA Atlas v0.30

**Interactive exploration of functional associations among rice transcriptional responses**

イネの転写応答間の機能的関連性を探索する解析ツール

![version](https://img.shields.io/badge/version-0.30-blue) ![comparisons](https://img.shields.io/badge/comparisons-1150-brightgreen) ![response components (F)](https://img.shields.io/badge/response%20components%20(F)-225090-brightgreen) ![biological relations (BRs)](https://img.shields.io/badge/biological%20relations%20(BRs)-54-brightgreen)

Developed by **Ohmori Lab**

## Access / アクセス

- [Launch CROSSA Atlas v0.30](https://5ww2cw2jb7-afk.github.io/CROSSA-Atlas/)
- [License / 利用条件](LICENSE.txt)

## Overview / 概要

CROSSA Atlas is a browser-based application for exploring functional associations among rice transcriptional responses, based on:

- 1,150 RNA-seq comparisons
- 225,090 recurrent response components (F)
- 54 fixed biological relations (BRs)

イネの転写応答間の機能的関連性を探索するブラウザベースのソフトウェアです。1,150件のRNA-seq比較、225,090個の反復応答成分（F）、54個の固定された生物学的関連（BRs）に基づきます。

## Analysis Modes / 解析モード

- **Paper-conformant mode:** reproduce the paper examples and explore user-selected comparisons using the 54 fixed BRs.
- **Exploration mode:** construct alternative BRs by adjusting network and community-detection parameters, then explore functional associations.

- **論文準拠モード：** 54個の固定BRを用いて論文の解析例を再現し、ユーザーが選択した比較を探索します。
- **自由探索モード：** ネットワークおよびコミュニティ検出のパラメータを調整して別のBRを構築し、機能的関連性を探索します。

## Interface and Export / 表示言語・出力

The application supports English and Japanese. Figures, ranked features, evidence and analysis settings can be exported.

英語・日本語に対応しています。図・遺伝子等の全順位・解析の根拠・実行条件を取得できます。

## Usage / 使用方法

No installation or account is required. Launch the application using the link above. For local offline use, keep all files in their original directory structure and open `index.html` in a current browser. The data files in `analysis/` are required.

インストールやアカウント登録は不要です。上記Webアプリのリンクから起動できます。オフライン利用時は配布ファイルのフォルダ構成を保ち、最新のブラウザで `index.html` を開いてください。`analysis/` 内のデータファイルが必要です。

## License and Data Sources / 利用条件・データ出典

CROSSA Atlas is available for non-commercial academic research and educational purposes under [LICENSE.txt](LICENSE.txt). Third-party materials remain subject to their respective terms. Please cite the original CROSSA publication and the relevant data sources, listed on the application home page and in the user guide.

CROSSA Atlasは、[LICENSE.txt](LICENSE.txt) に基づき、非商用の学術研究および教育目的で利用できます。第三者の資料にはそれぞれの利用条件が適用されます。CROSSAの原著論文および関連するデータ出典を引用してください。データ出典はソフトウェアのホーム画面とユーザーガイドを参照してください。

## Associated Publication / 関連論文

A manuscript describing the CROSSA analytical framework and its application to plant nutrition is currently submitted for publication. Citation information will be provided upon publication.

CROSSAの解析手法および植物栄養学への応用に関する論文は現在投稿中です。掲載後に引用情報を追記します。
