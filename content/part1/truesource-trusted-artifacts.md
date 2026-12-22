---
title: "TrueSource Trusted Artifacts"
description: "검증된 라이브러리와 이미지. 1코어가 1유닛입니다"
weight: 4
---

## 포함된 것

| 구분 | 내용 |
| --- | --- |
| 빌드된 라이브러리 | Java, Python, Node.js(npm) |
| 보안 이미지 | 보안을 강화한 컨테이너 이미지 |
| Helm 차트 | 쿠버네티스 설치 묶음 |

라이브러리는 격리된 환경에서 SLSA 3단계 기준으로 빌드합니다.

## 세는 기준

이 라이브러리를 넣은 앱이나 이 이미지를 실행하는 코어를 셉니다. **1코어가 1유닛**입니다.

## 빠져 있는 것

- **Spring Boot가 끌어오는 간접 의존성은 들어 있지 않습니다.** 이것은 [TrueSource Spring Enterprise](/part1/truesource-spring-enterprise/)에 있습니다.
- Postgres, MySQL, Valkey, RabbitMQ 이미지는 [TrueSource Data Services](/part1/truesource-data-services/)에서 받습니다.

## 출처

- [TrueSource Trusted Artifacts SPD, 2026-09-18](https://ftpdocs.broadcom.com/cadocs/0/TrueSource_Trusted_Artifacts_Specific_Program_Documentation_2026_09_18.pdf)
- [제품 문서](https://techdocs.broadcom.com/us/en/truesource-software/platform/truesource-trusted-artifacts/commercial/trusted-artifacts/index.html)
