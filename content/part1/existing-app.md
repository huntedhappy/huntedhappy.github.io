---
title: "기존 앱의 취약점을 Hub에서 보기"
date: 2026-12-22T10:00:00+09:00
weight: 2
description: "Tanzu에 배포하지 않은 앱도 소스가 Git에 있으면 Tanzu Hub에서 취약점(CVE)을 볼 수 있습니다. 라이브러리 목록을 Hub로 보내고 결과를 확인한 과정을 영상과 함께 정리했습니다."
cover: /images/covers/existing-app.jpg
video: { src: /videos/existing-app.mp4, length: "37초" }
tags: ["Tanzu", "TrueSource", "Tanzu Hub", "CVE", "Spring"]
products: [truesource-hub, truesource-spring-enterprise]
article_type: review
versions: ["Tanzu Hub 11.0.3"]
verified_at: 2026-12-22
status: verified
series: tanzu-truesource
series_order: 2
official_docs: [hub-docs]
error_codes:
  - symptom: "publish-sbom이 실패했는데 종료 코드가 0으로 나옴"
    fix: "종료 코드가 아니라 마지막에 Build configuration successfully published to the server가 나왔는지 확인합니다."
    anchor: "목록-보내기"
  - symptom: "다른 가지로 바꿔도 지난번 커밋 정보가 올라감"
    fix: "보내기 전에 target/.advisor 폴더를 지웁니다."
    anchor: "목록-보내기"
  - symptom: "원격에 있는 커밋인데 목록 보내기가 거부됨"
    fix: "원격 가지의 맨 끝 커밋에서 보냅니다."
    anchor: "목록-보내기"
---

Tanzu Hub는 Tanzu로 배포한 앱을 관리하는 화면이라고만 생각했다. 써 보니 Tanzu에 배포한 적 없는 앱도 취약점을 볼 수 있었다. 앱이 물리 서버에 있든 가상 머신에 있든, 소스가 Git에 있으면 된다.

서버나 운영체제를 검사하는 방식이 아니다. 소스가 쓰는 라이브러리 목록을 Hub로 보내고, Hub가 그 목록에서 알려진 취약점(CVE)을 찾는다. 그래서 앱을 옮기거나 운영 중인 서버를 건드릴 필요가 없다. 반대로 서버 운영체제의 취약점은 여기에 나오지 않는다.

## 공개 저장소로 해 본 결과

영상에 나오는 앱은 Cloud Foundry 예제인 [spring-music](https://github.com/cloudfoundry-samples/spring-music)이다. 마지막 커밋이 2023년 11월이고 Spring Boot 3.1.5를 쓴다.

| | TrueSource Hub | Tanzu Hub |
|---|---|---|
| 읽은 Spring 라이브러리 | 6개 | 42개 |
| 취약점 | 1건 | 26건 |
| 지원 상태 | 지원 종료 | 지원 종료 |
| 올릴 버전 | 3.5.19 | 3.5.19 |

같은 저장소인데 건수가 크게 다르다. 한쪽 제품이 더 잘 찾아서가 아니라 읽은 라이브러리 수가 달랐다. TrueSource Hub에 나온 6개는 모두 `spring-boot-starter`로 시작하는 것이었고, Tanzu Hub에는 빌드해서 뽑은 전체 목록(SBOM)을 보냈다.

다른 앱인 petclinic은 같은 커밋의 목록을 두 Hub에 똑같이 보냈다. 이때는 라이브러리 37개, 취약점이 있는 라이브러리 13개로 두 Hub의 결과가 같았다. 건수를 비교할 때는 무엇을 보냈는지부터 맞춰야 한다.

## 목록 보내기

저장소 폴더에서 Hub에 로그인하고 목록을 보내면 된다. 아래는 Maven으로 빌드하는 petclinic에서 쓴 명령이다.

```bash
cf login -a https://hub.example.com
cd spring-petclinic
rm -rf target/.advisor
cf repo publish-sbom -b mvn
```

마지막에 `Build configuration successfully published to the server`가 나오면 Hub의 **Spring Insights** 화면에 저장소가 보인다.

해 보면서 막혔던 것은 세 가지다.

- **성공했는지는 마지막 문장으로 확인한다.** 로그인이 안 된 상태에서 실패했는데도 종료 코드가 0으로 나온 적이 있다. 자동화에 넣을 때 종료 코드만 보면 놓친다.
- **보내기 전에 `target/.advisor`를 지운다.** 남아 있으면 다른 가지로 바꿔도 지난번 커밋 정보가 그대로 올라갔다.
- **원격 가지의 맨 끝 커밋에서 보낸다.** 이미 원격에 있는 커밋이라도 가지의 맨 끝이 아니면 거부됐다.

## 두 Hub의 차이

TrueSource Hub는 [Tanzu Hub에서 Spring에 필요한 기능만 추린 구성](https://techdocs.broadcom.com/us/en/vmware-tanzu/platform/tanzu-hub/11-0/tnz-hub/install-planning.html)이다. 직접 써 본 범위에서는 이렇게 나뉘었다.

| 할 일 | TrueSource Hub | Tanzu Hub |
|---|---|---|
| Git 저장소의 Spring 라이브러리 취약점 보기 | 됨 | 됨 |
| 지원이 끝난 버전과 올릴 버전 보기 | 됨 | 됨 |
| 앱 배포와 운영 | 안 됨 | 됨 |
| 배포한 앱의 취약점 보기 | 안 됨 | 됨 |

배포한 앱을 운영하는 화면은 [Tanzu Hub에서 앱 상태와 취약점 보기](../tanzu-hub/)에, 찾은 취약점을 고치는 과정은 [Application Advisor로 Spring Boot 올리기](../app-advisor/)에 적었다. 라이선스에 무엇이 들어 있는지는 [라이선스 글](../licenses/)에 있다.

<p class="written">2026년 12월 22일, 시험 환경의 Tanzu Hub 11.0.3과 TrueSource Hub에서 확인한 결과입니다.</p>