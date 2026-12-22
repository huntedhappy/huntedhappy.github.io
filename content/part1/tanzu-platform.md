---
title: "Tanzu Platform"
description: "앱 플랫폼. 앱과 서비스 인스턴스 개수로 셉니다"
weight: 1
---

## 포함된 것

| 구성 | 쓸 수 있는 곳 | 유닛 |
| --- | --- | --- |
| Core Services | Tanzu Platform 안 | 인스턴스 1개 = 6 |
| Data Services | Tanzu Platform 안 | 인스턴스 1개 = 6 |
| Image Services | Tanzu Platform 안 | 인스턴스 1개 = 6 |
| Spring Services | Tanzu Platform 안 | 인스턴스 1개 = 6 |
| AI-ready data foundations | 아래 제한 참고 | 1코어 = 6 |
| TKGi | 원문에 제한 없음 | 1코어 = 1 |

인스턴스는 **앱 인스턴스(AI)**와 데이터베이스 같은 **서비스 인스턴스(SI)**를 말합니다.

**Tanzu Hub**는 이 목록에 따로 적혀 있지 않습니다. 설치 문서에는 Tanzu Platform 권리가 있는 고객이 전체 기능을 쓴다고 나옵니다. [두 Hub의 차이](/part1/hub-editions/)에서 비교합니다.

## 서비스 인스턴스로 세는 것

Postgres, MySQL, Valkey, RabbitMQ, Kafka, AI Services입니다. Elastic Application Runtime이 내부에서 쓰는 MySQL은 세지 않습니다. GemFire는 코어로 세며 Tanzu Data Intelligence 구독이 필요합니다.

## 제한

- 앱과 서비스 인스턴스를 합쳐 **최소 100개**를 배정해야 합니다. 유닛으로는 600입니다.
- Core, Data, Image, Spring Services는 Tanzu Platform 밖에서 따로 쓸 수 없습니다.
- Greenplum과 GemFire는 AI-ready data foundations 용도로만 쓸 수 있습니다.
- Router 같은 플랫폼 자체 구성 요소는 유닛에서 빠집니다.
- 매월 말 이후 10일 안에 사용량을 Broadcom에 보내야 합니다.

## 계산 예

| 사용량 | 계산 | 유닛 |
| --- | --- | ---: |
| 앱 인스턴스 120개, 서비스 인스턴스 20개 | 140 × 6 | 840 |
| AI-ready data foundations 16코어 | 16 × 6 | 96 |
| TKGi 64코어 | 64 × 1 | 64 |
| **합계** | | **1,000** |

## 원문에 없는 내용

Image Services에 어떤 이미지가 들어가는지, Tanzu Hub가 여섯 구성 중 어디에 속하는지는 SPD에 적혀 있지 않습니다. 계약 전에 확인해야 합니다.

## 출처

- [Tanzu Platform SPD, 2026-10-22](https://ftpdocs.broadcom.com/cadocs/0/VMware_Tanzu_Platform_Specific_Program_Documentation_2026_10_22.pdf)
- [Tanzu Platform 유닛 계산](https://techdocs.broadcom.com/us/en/vmware-tanzu/platform/tanzu-platform/11-0/about-tnz-platform/tanzu_platform_units.html)
- [Tanzu Platform 11.0 구성 요소](https://techdocs.broadcom.com/us/en/vmware-tanzu/platform/tanzu-platform/11-0/about-tnz-platform/index.html)
