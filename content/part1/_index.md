---
title: "1부. Tanzu와 TrueSource 라이선스"
linkTitle: "1부. Tanzu와 TrueSource 라이선스"
description: "어떤 라이선스에 무엇이 들어 있고, 무엇을 기준으로 수량을 세는지 정리합니다."
weight: 1
part: 1
toc: false
cascade:
  type: docs
---

라이선스 원문은 **Tanzu 2개, TrueSource 3개**로 나뉩니다.

{{< license-map >}}

## 먼저 알아 둘 세 가지

1. **Tanzu Platform에 Tanzu Data Intelligence는 들어 있지 않습니다.** Platform의 Greenplum과 GemFire는 AI-ready data foundations 용도로만 쓸 수 있고, 다른 용도로 쓰려면 라이선스가 따로 필요합니다.
2. **이름이 비슷해도 다른 권리입니다.** Tanzu Platform의 Data Services는 Platform 안에서만 쓸 수 있습니다. TrueSource Data Services는 물리 서버, 가상 머신, 쿠버네티스에서 씁니다.
3. **세는 기준이 다릅니다.** Tanzu Platform은 주로 앱과 서비스 개수, 나머지는 코어로 셉니다.

## 필요한 것으로 찾기

| 필요한 것 | 볼 라이선스 |
| --- | --- |
| 소스를 올려 앱을 빌드하고 실행하는 플랫폼 | [Tanzu Platform](/part1/tanzu-platform/) |
| Greenplum, GemFire, Data Lake로 대용량 데이터 처리 | [Tanzu Data Intelligence](/part1/tanzu-data-intelligence/) |
| 오래된 Spring 버전의 보안 패치와 업그레이드 | [TrueSource Spring Enterprise](/part1/truesource-spring-enterprise/) |
| 검증된 라이브러리, 컨테이너 이미지, Helm 차트 | [TrueSource Trusted Artifacts](/part1/truesource-trusted-artifacts/) |
| Platform 없이 Postgres, MySQL, Valkey, RabbitMQ 운영 | [TrueSource Data Services](/part1/truesource-data-services/) |

## 세는 기준

| 라이선스 | 기준 | 최소 수량 | 사용량 보고 |
| --- | --- | --- | --- |
| Tanzu Platform | 앱 또는 서비스 인스턴스 1개 = 6유닛 | 인스턴스 합계 100개 | 매월 말 이후 10일 안 |
| Tanzu Data Intelligence | 코어를 제품별 비율로 환산 | 원문에 없음 | 요청 시 6개월마다 |
| Spring Enterprise | 1코어 = 1유닛 | 원문에 없음 | 원문에 없음 |
| Trusted Artifacts | 1코어 = 1유닛 | 원문에 없음 | 원문에 없음 |
| TrueSource Data Services | 클러스터 전체 코어 | 프로세서당 16코어 | 요청 시 6개월마다 |

{{< written-spd >}}
