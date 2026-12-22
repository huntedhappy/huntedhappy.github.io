---
title: "Tanzu Data Intelligence"
description: "데이터 제품 묶음. 제품마다 다른 비율로 코어를 환산합니다"
weight: 2
---

예전 이름은 **Tanzu Data Suite**입니다. Tanzu Platform과는 다른 라이선스입니다.

## 포함된 것과 환산 비율

| 제품 | 용도 | 사용 코어 | 유닛 |
| --- | --- | ---: | ---: |
| Greenplum | 대용량 분석 데이터베이스 | 1 | 5 |
| GemFire | 인메모리 데이터 저장소 | 1 | 5 |
| RabbitMQ | 메시지 큐 | 1 | 1 |
| Data Flow | 실시간 데이터 흐름 | 2 | 1 |
| Data Lake | HDFS 저장소 | 3 | 1 |
| Postgres | 관계형 데이터베이스 | 3 | 1 |
| MySQL | 관계형 데이터베이스 | 3 | 1 |
| Valkey | 캐시 | 3 | 1 |
| Data Services Manager | 데이터베이스 생성과 운영 | 3 | 1 |

구매한 유닛은 구독 기간 중 언제든 필요한 제품에 나눠 배정할 수 있습니다.

## 계산 예

| 사용량 | 계산 | 유닛 |
| --- | --- | ---: |
| Greenplum 16코어 | 16 × 5 | 80 |
| Postgres 48코어 | 48 ÷ 3 | 16 |
| **합계** | | **96** |

## 제한

- 설치한 모든 시스템에 라이선스가 필요합니다. 재해 복구 전환을 시험하는 예비 환경은 1년에 10일까지 예외입니다.
- Broadcom이 요청하면 6개월마다 사용량을 보내야 합니다.
- 구독이 끝나면 Greenplum, GemFire, Data Flow, Data Services Manager는 프로그램과 함께 이 소프트웨어가 만든 데이터 파일까지 지워야 합니다.

## 이름이 비슷한 기능

Tanzu Hub 메뉴에 있는 **Data Intelligence**는 Tanzu Platform의 AI-ready data foundations 기능입니다. 이 라이선스와는 다릅니다.

## 출처

- [Tanzu Data Intelligence SPD, 2026-05-22](https://ftpdocs.broadcom.com/cadocs/0/VMware_Tanzu_Data_Intelligence_Specific_Program_Documentation_2026_05_22.pdf)
- [Tanzu Platform 11.0 구성 요소](https://techdocs.broadcom.com/us/en/vmware-tanzu/platform/tanzu-platform/11-0/about-tnz-platform/index.html)
