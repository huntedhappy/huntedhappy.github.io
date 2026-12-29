# huntedhappy.github.io

글은 `content` 폴더의 마크다운 파일입니다.

- 글: `content/part1`(Tanzu와 TrueSource), `content/part2`(그 밖의 인프라). 폴더 이름은 글 주소에 들어 있어 바꾸지 않습니다. 글이 어느 주제에 나올지는 `tags`와 `products`로 정합니다.
- 제품 정보: `data/products/*.yaml`에 제품을 더하면 `/products/`에 페이지가 생깁니다. `data/categories.yaml`의 `vmware` 묶음에도 id를 넣어야 하고, 빠지면 빌드가 멈춥니다.
- 라이선스 구성: `data/entitlements.yaml`(VCF, VVF, VCF Edge 포함 여부), `data/license_status.yaml`(표시 종류), `data/comparisons.yaml`(비교표), `data/sources.yaml`(출처 주소). 내용을 다시 확인하면 제품의 `verified_at`도 고칩니다.
- 글과 제품 잇기: 글 맨 위에 `products: [vks, nsx]`처럼 적거나, 제품의 `related_tags`에 태그를 넣습니다.
- 제품 그림: `data/pictures.yaml`에 제품 id로 적으면 제품 페이지 맨 위에 구조 그림이 나옵니다. 쓰는 법은 파일 맨 위에 있습니다. 적은 뒤 `node scripts/scene-structure.mjs`를 실행하고 안내된 주소를 열면 3D 사진을 찍습니다. `icon`은 제품 카드 아이콘이라 꼭 적습니다.
- 아이콘: `data/pics.yaml`에 이름과 출처가 있습니다. 색이 있는 공식 로고는 `assets/pics/logo`, 한 색 선 그림은 `assets/pics/line`에 넣습니다. 제품과 기술에는 그 공식 아이콘만 쓰고, 로고의 모양과 색은 바꾸지 않습니다.
- 주제 카드 아이콘: `data/categories.yaml`의 `pic`
- 글 목록 그림: 글의 `cover`를 줄여서 씁니다. 줄였을 때 알아보기 어려우면 글 맨 위에 `pic: gitlab`처럼 아이콘 이름을 적습니다.
- 이미지: `static/images` / 영상: `static/videos`
- 영상 넣기: 글 맨 위에 `cover`(대표 장면)와 `video: { src: /videos/파일.mp4, length: "1분 31초" }`를 적으면 글 첫머리에 재생기가 나옵니다. 파일은 GitHub 제한(개당 100MB)보다 훨씬 작게, 되도록 10MB 안쪽으로 줄입니다.
- 미리 보기: `hugo server` 실행 후 http://localhost:1313
- 새 글: 해당 폴더에 `.md` 파일을 만들고 맨 위에 `title`, `description`, `date`, `weight`(순서)를 적습니다. 아래 항목은 모두 선택이고, 없으면 화면에 나오지 않습니다. 확인하지 않은 값은 적지 않습니다.

  | 항목 | 쓰는 법 |
  |---|---|
  | `products` | 제품 id. `[vks, nsx]` |
  | `versions` | 글에서 쓴 버전. `["Tanzu Hub 11.0.3"]` |
  | `article_type` | `data/article_types.yaml`의 id |
  | `status`, `verified_at` | `data/post_status.yaml`의 id. `verified`면 확인한 날짜도 적습니다. |
  | `changed` | 지금은 달라진 점. 적으면 글 위에 안내가 나오고 "변경 사항 있음"으로 표시합니다. |
  | `series`, `series_order` | `data/series.yaml`의 id와 순서 |
  | `related`, `prerequisites` | 글 주소. `[/part2/devops/argo]` |
  | `official_docs`, `kb` | `data/sources.yaml`의 id 또는 `{ title, url }` |
  | `error_codes` | `symptom`, `fix`는 필수. `text`(본문에 있는 오류 문구), `cause`, `anchor`는 선택. 문제 해결 페이지에 모입니다. |
  | `lastmod` | 내용을 고친 날짜 |
- 검색: 같은 뜻의 말은 `data/synonyms.yaml` 한 줄에 함께 적습니다.
- 명령어 모음: `data/commands.yaml` / 라이선스 변경 이력: `data/license_changes.yaml`
- 검사: `hugo --gc --minify --printPathWarnings --panicOnWarning` 다음에 `node scripts/check.mjs`. 배포할 때도 자동으로 돌고, 걸리면 올라가지 않습니다. 새 글을 올린 뒤 `node scripts/check.mjs --save`를 하면 그 주소도 지켜야 할 목록(`scripts/urls.txt`)에 들어갑니다.
- 배포: `master`에 푸시하면 자동으로 올라갑니다. 저장소 Settings > Pages의 Source가 GitHub Actions여야 합니다.
- 테마: `themes/hextra`는 Hextra 0.13.0에서 이 사이트가 쓰는 부분만 남긴 것입니다. 원본으로 덮어쓰면 뺀 기능이 다시 들어옵니다.
