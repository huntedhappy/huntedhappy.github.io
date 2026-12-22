---
title: "TrueSource Data Services"
description: "데이터 엔진 4종과 관리 도구. 클러스터 전체 코어로 셉니다"
weight: 5
---

## 포함된 것

| 제품 | 용도 |
| --- | --- |
| Postgres, MySQL | 관계형 데이터베이스 |
| Valkey | 캐시 |
| RabbitMQ | 메시지 큐 |
| Data Services Manager | 데이터베이스 생성, 패치, 백업 |

물리 서버, 가상 머신, 컨테이너, 쿠버네티스에서 쓸 수 있습니다. 오픈소스판 Postgres, MySQL, Valkey, RabbitMQ도 지원 대상입니다.

## 세는 기준

| 설치한 곳 | 필요한 코어 수 |
| --- | --- |
| 자체 클러스터 | 클러스터에 속한 **모든 서버의 코어** |
| 물리 서버 | 그 서버의 모든 코어 |
| 클라우드 인스턴스 | 그 인스턴스의 코어 |

자체 클러스터와 물리 서버는 **프로세서당 최소 16코어**로 셉니다. BIOS에서 꺼 둔 코어도 포함합니다.

데이터베이스 가상 머신이 4코어뿐이어도 클러스터 전체를 셉니다. 전용 클러스터로 나눌지 먼저 검토하는 것이 좋습니다.

## 계산 예

| 클러스터 | 계산 | 코어 |
| --- | --- | ---: |
| 서버 4대, 프로세서 2개씩, 프로세서당 24코어 | 4 × 2 × 24 | 192 |
| 서버 3대, 프로세서 2개씩, 프로세서당 12코어 | 3 × 2 × 16(최소) | 96 |

## 출처

- [TrueSource Data Services SPD, 2026-09-01](https://ftpdocs.broadcom.com/cadocs/0/TrueSource_Data_Services_Specific_Program_Documentation_2026_09_01.pdf)
- [제품 소개](https://www.broadcom.com/products/software/truesource/data-services)
