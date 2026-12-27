---
title: "Tanzu Hub에서 앱 상태와 취약점 보기"
date: 2026-12-22T11:00:00+09:00
weight: 3
description: "Tanzu Hub에서 앱 상태와 자원 사용량을 보고, 배포한 앱의 취약점과 저장소 지원 상태를 확인하는 방법입니다. 취약점이 0건으로 보일 때 확인할 점도 다룹니다."
cover: /images/covers/tanzu-hub.jpg
video: { src: /videos/tanzu-hub.mp4, length: "1분 31초" }
tags: ["Tanzu", "Tanzu Hub", "CVE", "Spring"]
article_type: review
versions: ["Tanzu Hub 11.0.3"]
verified_at: 2026-12-22
status: verified
series: tanzu-truesource
series_order: 3
official_docs: [hub-docs]
error_codes:
  - symptom: "Tanzu Hub에서 취약점이 0건으로 보임"
    fix: "위쪽 Foundations 선택이 맞는지 보고, 배포 직후라면 앱의 상태 표시가 정상으로 바뀐 뒤에 다시 봅니다."
    anchor: "0건으로-보일-때-확인할-것"
  - symptom: "Spring Boot를 올렸는데 취약점이 남음"
    fix: "실행 환경의 Java에 남은 것입니다. 새 Java 빌드팩을 추가하고 앱을 다시 배포합니다."
    anchor: "앱을-고쳐도-남는-취약점"
---

Tanzu로 배포한 앱은 Tanzu Hub 한곳에서 상태를 보고, 크기를 바꾸고, 취약점까지 볼 수 있다. 영상은 시험 환경의 Tanzu Hub 화면을 직접 눌러 가며 녹화한 것이다.

## 앱 상태 보기

**Apps** 화면에는 앱이 몇 개 있고 몇 개가 실행 중인지 먼저 나온다. 시험 환경에서는 25개 중 20개가 실행 중이었다. 이름으로 검색해 앱을 열면 요청량, 오류, 응답 시간, 메모리 사용량이 한 화면에 나온다.

실행 개수와 메모리는 같은 화면의 **Scale**에서 바꾼다.

## 배포한 앱의 취약점 보기

**Vulnerability Insights**의 **Apps** 탭은 실제로 배포된 앱에 든 라이브러리를 본다. 시험 환경에서는 24개 앱에 취약점이 있었다.

앱을 누르면 어떤 라이브러리의 어떤 CVE인지 목록이 나온다. petclinic 하나를 Spring Boot 버전만 다르게 배포해 놓고 비교했다.

| 배포한 petclinic | 취약점 | 심각 | 높음 | 중간 | 낮음 |
|---|---|---|---|---|---|
| Spring Boot 2.7.3 | 126건 | 17 | 57 | 44 | 8 |
| Spring Boot 2.7.37.1 (보안 패치) | 32건 | 2 | 12 | 14 | 4 |
| Spring Boot 4.1.4 | 0건 | 0 | 0 | 0 | 0 |

2026년 12월 22일까지 알려진 취약점 기준이고, 앱에 든 라이브러리만 센 숫자다. 0건이라고 해서 취약점이 전혀 없다는 뜻은 아니다.

목록에는 점수가 두 가지로 나온다. 하나는 원래 심각도이고, 다른 하나는 내 환경을 반영해 다시 매긴 점수(Environmentally Adjusted)다. 예를 들어 Tomcat의 CVE-2025-55754는 심각(9.7)에서 높음(8.8)으로 내려갔다. 점수가 내려가도 취약점이 사라진 것은 아니어서, 먼저 고칠 순서를 정하는 데 쓰면 된다.

## 저장소의 지원 상태 보기

**Spring Insights**는 배포한 앱이 아니라 Git 저장소를 본다. petclinic 저장소에서는 Spring 라이브러리 21개가 모두 무료 지원이 끝난 버전이었고, 11개에 취약점이 있었다. 각 줄에 올릴 버전과 올리는 데 드는 수고가 함께 나온다.

두 화면은 보는 대상이 다르다.

| | Spring Insights | Vulnerability Insights의 Apps |
|---|---|---|
| 보는 대상 | Git 저장소 | 배포한 앱 |
| 세는 범위 | Spring 라이브러리 | 앱에 든 모든 라이브러리 |
| 올릴 버전 안내 | 있음 | 없음 |

## 0건으로 보일 때 확인할 것

- **위쪽 Foundations 선택을 확인한다.** 앱이 없는 Foundation이 골라져 있어서 0건으로 보인 적이 있다.
- **배포 직후에는 조금 기다린다.** 검사가 끝나기 전에도 0건으로 나온다. 앱 옆의 상태 표시가 정상으로 바뀐 뒤의 숫자를 봐야 한다.

## 앱을 고쳐도 남는 취약점

Spring Boot 4.1.4로 올린 앱도 실행 환경의 Java에는 취약점이 2건 남아 있었다. 앱 소스를 고쳐서 없앨 수 있는 것이 아니어서, 플랫폼에 새 Java 빌드팩(5.5.0)을 추가하고 앱을 다시 배포하니 0건이 됐다. 앱 담당자가 할 일과 플랫폼 담당자가 할 일이 화면에서 나뉘어 보이는 점이 좋았다.

2.7에서 4.1까지 올린 과정은 [Application Advisor로 Spring Boot 올리기](../app-advisor/)에 적었다.

<p class="written">2026년 12월 22일, 시험 환경의 Tanzu Hub 11.0.3에서 확인한 결과입니다. 앱 주소와 계정은 영상에서 가렸습니다.</p>