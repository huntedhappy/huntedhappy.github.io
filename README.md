# huntedhappy.github.io

글은 `content` 폴더의 마크다운 파일입니다.

- 1부: `content/part1` / 2부: `content/part2`
- 이미지: `static/images` / 영상: `static/videos`
- 영상 넣기: 글 맨 위에 `cover`(대표 장면)와 `video: { src: /videos/파일.mp4, length: "1분 31초" }`를 적으면 글 첫머리에 재생기가 나옵니다. 파일은 GitHub 제한(개당 100MB)보다 훨씬 작게, 되도록 10MB 안쪽으로 줄입니다.
- 미리 보기: `hugo server` 실행 후 http://localhost:1313
- 새 글: 해당 폴더에 `.md` 파일을 만들고 맨 위에 `title`, `description`, `weight`(순서)를 적습니다.
- 배포: `master`에 푸시하면 자동으로 올라갑니다. 저장소 Settings > Pages의 Source가 GitHub Actions여야 합니다.
- 테마: `themes/hextra`는 Hextra 0.13.0에서 이 사이트가 쓰는 부분만 남긴 것입니다. 원본으로 덮어쓰면 뺀 기능이 다시 들어옵니다.
