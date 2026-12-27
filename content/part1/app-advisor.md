---
title: "Application Advisor로 Spring Boot 2.7에서 4.1까지 올리기"
date: 2026-12-22T12:00:00+09:00
weight: 4
description: "Java 8과 Spring Boot 2.7로 만든 앱을 Tanzu Application Advisor로 Spring Boot 4.1까지 10단계로 올린 기록입니다. 단계별 적용 방법, 취약점 변화, 그대로 되지 않은 부분을 정리했습니다."
cover: /images/covers/app-advisor.jpg
video: { src: /videos/app-advisor.mp4, length: "56초" }
tags: ["Tanzu", "TrueSource", "Application Advisor", "CVE", "Spring"]
article_type: review
versions: ["Spring Boot 2.7.3", "Spring Boot 4.1.4"]
verified_at: 2026-12-22
status: verified
series: tanzu-truesource
series_order: 4
official_docs: [advisor-docs]
error_codes:
  - symptom: "Spring Boot를 올리는 중에 코드 서식 검사에서 멈춤"
    fix: "spring-javaformat:apply로 서식을 맞춘 뒤 다시 실행합니다."
    anchor: "그대로-되지-않은-것"
---

취약점은 찾는 것보다 고치는 것이 더 어렵다. 목록을 받아도 무엇을 어디까지 올려야 하는지, 올리면 코드가 깨지지 않는지 알기 어렵다. Application Advisor는 올리는 순서를 정해 주고 소스도 직접 고쳐 준다.

시험한 앱은 Java 8과 Spring Boot 2.7.3을 쓰는 petclinic이다. 배포해서 보니 취약점이 126건 나왔다.

## 순서 받기

```bash
cf repo upgrade-plan -b mvn
```

Java 8에서 17로, Spring Boot 2.7에서 4.1까지 10단계로 나눈 계획이 나왔다. 한 번에 뛰지 않고 한 버전씩 올라간다.

| 단계 | Spring Boot | Java |
|---|---|---|
| 시작 | 2.7.3 | 8 |
| 1 | 2.7.3 | 11 |
| 2 | 2.7.3 | 17 |
| 3 | 3.0.13 | 17 |
| 4 | 3.1.12 | 17 |
| 5 | 3.2.12 | 17 |
| 6 | 3.3.13 | 17 |
| 7 | 3.4.13 | 17 |
| 8 | 3.5.16 | 17 |
| 9 | 4.0.11 | 17 |
| 10 | 4.1.4 | 17 |

## 한 단계씩 적용하기

```bash
cf repo build-sbom -b mvn
cf repo apply-upgrade-plan -b mvn
```

첫 명령은 지금 소스의 라이브러리 목록을 새로 만든다. 한 단계를 올리면 목록이 달라지므로 단계마다 두 명령을 차례로 실행한다.

적용 명령은 한 번에 한 단계만 올린다. 버전 숫자만 바꾸는 것이 아니라 코드도 고친다. Spring Boot 3으로 넘어갈 때 필요한 `javax`에서 `jakarta`로 바꾸는 작업까지 되어 있었다.

```diff
-import javax.persistence.Entity;
-import javax.validation.constraints.NotEmpty;
+import jakarta.persistence.Entity;
+import jakarta.validation.constraints.NotEmpty;
```

10단계를 마쳤을 때 바뀐 파일은 30개였다. 단계마다 테스트 41개를 돌렸고 실패는 없었다(1개는 원래 건너뛰는 테스트).

바뀐 내용은 Git 변경 요청으로 올려 평소처럼 검토할 수도 있다. 첫 단계를 변경 요청으로 올려 보니 Hub의 **Upgrade Pull Requests** 탭에도 검토 중으로 나왔다. 도구가 운영에 바로 반영하는 것이 아니라 팀이 보고 결정한다.

## 올린 뒤의 결과

올린 앱을 따로 배포해 기존 버전과 비교했다.

| 배포한 petclinic | 취약점 |
|---|---|
| Spring Boot 2.7.3 | 126건 |
| Spring Boot 2.7.37.1 (보안 패치, Advisor로 만든 것은 아님) | 32건 |
| Spring Boot 4.1.4 (Advisor로 올림) | 0건 |

2026년 12월 22일까지 알려진 취약점 기준이고, 앱에 든 라이브러리만 센 숫자다.

## 그대로 되지 않은 것

- **코드 서식 검사:** 3단계에서 프로젝트의 서식 검사에 걸렸다. 서식을 맞추는 명령(`spring-javaformat:apply`)을 넣고 나서 통과했다.
- **샘플 앱의 한계:** petclinic은 테스트가 잘 갖춰진 예제다. 사내 라이브러리를 쓰거나 테스트가 부족한 앱은 이만큼 매끄럽지 않을 것이다.
- **적용 범위:** Spring 앱을 위한 도구라 모든 앱에 쓸 수 있는 것은 아니다.

## 명령 이름

이 글에서는 Tanzu Platform에서 쓰는 `cf repo` 명령을 썼다. Application Advisor를 따로 쓸 때는 [`advisor` 명령](https://techdocs.broadcom.com/us/en/vmware-tanzu/spring/application-advisor/1-6/app-advisor/cli-reference.html)이 같은 일을 한다.

| 하는 일 | cf repo | advisor |
|---|---|---|
| 라이브러리 목록 만들기 | `cf repo build-sbom` | `advisor build-config get` |
| 계획 보기 | `cf repo upgrade-plan` | `advisor upgrade-plan get` |
| 한 단계 적용 | `cf repo apply-upgrade-plan` | `advisor upgrade-plan apply` |

제품 문서에 따르면 Tanzu Platform 고객은 `cf repo`를, TrueSource Spring Enterprise 고객은 `advisor`를 쓴다. 어느 라이선스에 Application Advisor가 들어 있는지는 [라이선스 글](../licenses/#truesource-spring-enterprise)에 정리했다.

<p class="written">2026년 12월 22일, 시험 환경에서 확인한 결과입니다. 원래 가지에는 병합하지 않았습니다.</p>