---
title: "겹치는 제품 비교"
description: "같은 이름의 제품이 어느 라이선스에 어떤 조건으로 있는지"
weight: 6
---

## 데이터 제품

| 제품 | Tanzu Platform | Data Intelligence | TrueSource Data Services |
| --- | --- | --- | --- |
| Postgres, MySQL, Valkey | Platform 안에서만 | 포함 | 포함 |
| RabbitMQ | Platform 안에서만 | 포함 | 포함 |
| Kafka | Platform 안에서만 | 없음(Data Flow가 Kafka 기반) | 없음 |
| Data Services Manager | 없음 | 포함 | 포함 |
| Greenplum, GemFire | AI-ready 용도만 | 포함 | 없음 |
| Data Lake | 없음 | 포함 | 없음 |

같은 Postgres라도 세는 방법이 다릅니다.

| 라이선스 | Postgres를 세는 방법 |
| --- | --- |
| Tanzu Platform | 서비스 인스턴스 1개 = 6유닛 |
| Data Intelligence | 3코어 = 1유닛 |
| TrueSource Data Services | 클러스터 전체 코어 |

유닛은 라이선스마다 따로 쓰는 단위라서 숫자만 놓고 비싸고 싼 것을 비교할 수 없습니다.

## Spring, 라이브러리, 이미지

| 제품 | Tanzu Platform | Spring Enterprise | Trusted Artifacts |
| --- | --- | --- | --- |
| Spring | Platform 안에서만 | 포함 | 없음 |
| Spring Boot 간접 의존성 | 원문에 없음 | 포함 | 없음 |
| Java, Python, Node.js 라이브러리 | 원문에 없음 | 없음 | 포함 |
| 이미지 | Image Services, Platform 안에서만 | Build Service로 직접 만듦 | 완성된 이미지 포함 |

## 따로 게시된 다른 라이선스

**Tanzu Data Services**와 **Tanzu RabbitMQ**의 2025년 8월 SPD도 아직 공개돼 있습니다. 둘 다 Tanzu Platform 안에서 쓰는 권리는 없습니다. 지금도 새로 살 수 있는지는 공개 문서로 확인하지 못했습니다.

| 이름 | 들어 있는 것 |
| --- | --- |
| Tanzu Data Services | Data Lake, MySQL, Postgres, Valkey |
| Tanzu RabbitMQ | RabbitMQ |
| TrueSource Data Services | MySQL, Postgres, Valkey, RabbitMQ, Data Services Manager |

Tanzu Data Services와 TrueSource Data Services는 이름이 비슷하지만 구성이 다릅니다.

## 출처

- [Tanzu Platform SPD, 2026-10-22](https://ftpdocs.broadcom.com/cadocs/0/VMware_Tanzu_Platform_Specific_Program_Documentation_2026_10_22.pdf)
- [Tanzu Data Intelligence SPD, 2026-05-22](https://ftpdocs.broadcom.com/cadocs/0/VMware_Tanzu_Data_Intelligence_Specific_Program_Documentation_2026_05_22.pdf)
- [TrueSource Spring Enterprise SPD, 2026-10-06](https://ftpdocs.broadcom.com/cadocs/0/TrueSource_Spring_Enterprise_Specific_Program_Documentation_2026_10_06.pdf)
- [TrueSource Trusted Artifacts SPD, 2026-09-18](https://ftpdocs.broadcom.com/cadocs/0/TrueSource_Trusted_Artifacts_Specific_Program_Documentation_2026_09_18.pdf)
- [TrueSource Data Services SPD, 2026-09-01](https://ftpdocs.broadcom.com/cadocs/0/TrueSource_Data_Services_Specific_Program_Documentation_2026_09_01.pdf)
- [Tanzu Platform SPD 이전판, 2026-04-27](https://ftpdocs.broadcom.com/cadocs/0/VMware_Tanzu_Platform_Specific_Program_Documentation_2026_04_27.pdf): Data Services 세부 목록
- [Tanzu Data Services SPD, 2025-08-18](https://ftpdocs.broadcom.com/cadocs/0/contentimages/VMware_Tanzu_Data_Services_Specific_Program_Documentation_2025_08_18.pdf)
- [Tanzu RabbitMQ SPD, 2025-08-18](https://ftpdocs.broadcom.com/cadocs/0/contentimages/VMware_Tanzu_RabbitMQ_Specific_Program_Documentation_2025_08_18.pdf)
