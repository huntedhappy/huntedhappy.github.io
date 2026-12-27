---
title: "Tanzu와 TrueSource 라이선스에 들어 있는 것"
linkTitle: "Tanzu와 TrueSource 라이선스에 들어 있는 것"
date: 2026-12-22T09:00:00+09:00
description: "어떤 라이선스에 무엇이 포함되어 있고, 각각 무슨 일을 하는지 정리했습니다."
weight: 1
cover: /images/covers/licenses.jpg
toc: false
layout: wide
aliases:
  - /part1/tanzu-platform/
  - /part1/tanzu-data-intelligence/
  - /part1/truesource-spring-enterprise/
  - /part1/truesource-trusted-artifacts/
  - /part1/truesource-data-services/
  - /part1/overlap/
  - /part1/hub-editions/
tags: ["Tanzu", "TrueSource", "라이선스"]
products: [tanzu-platform, tanzu-data-intelligence, truesource-spring-enterprise, truesource-trusted-artifacts, truesource-data-services]
lastmod: 2026-12-23T00:09:03+09:00
article_type: license
verified_at: 2026-12-22
status: verified
series: tanzu-truesource
series_order: 1
official_docs: [tp-spd, tdi-spd, tsse-spd, tsta-spd, tsds-spd]
---

라이선스마다 들어 있는 제품과 쓸 수 있는 곳이 다릅니다. 이름이 같은 제품도 어느 라이선스로 받았는지에 따라 조건이 달라집니다. 먼저 그림에서 무엇이 어디에 들어 있는지 보고, 아래에서 라이선스별 설명을 읽으면 됩니다.

{{< license-map >}}

{{< license-detail >}}

## 헷갈리기 쉬운 것

- **같은 Postgres라도 쓰는 곳이 다릅니다.** Tanzu Platform에서 실행하는 앱에는 Tanzu Platform의 Data Services를 씁니다. Tanzu Platform 밖에서 쓰려면 Tanzu Data Intelligence나 TrueSource Data Services를 봅니다.
- **Tanzu Platform에 Tanzu Data Intelligence는 포함되지 않습니다.** Tanzu Hub에도 Data Intelligence라는 메뉴가 있지만, 이 라이선스와는 다른 Tanzu Hub의 기능입니다.
- **Greenplum, GemFire, Data Flow, Data Lake가 필요하면** TrueSource Data Services가 아니라 Tanzu Data Intelligence를 봅니다.
- **Spring Boot가 함께 쓰는 라이브러리는 Spring Enterprise에 있습니다.** Trusted Artifacts의 Java 라이브러리에는 들어 있지 않습니다.

## 출처

{{< written-spd >}}

- [Tanzu Platform, 2026-10-22](https://ftpdocs.broadcom.com/cadocs/0/VMware_Tanzu_Platform_Specific_Program_Documentation_2026_10_22.pdf)
- [Tanzu Data Intelligence, 2026-05-22](https://ftpdocs.broadcom.com/cadocs/0/VMware_Tanzu_Data_Intelligence_Specific_Program_Documentation_2026_05_22.pdf)
- [TrueSource Data Services, 2026-09-01](https://ftpdocs.broadcom.com/cadocs/0/TrueSource_Data_Services_Specific_Program_Documentation_2026_09_01.pdf)
- [TrueSource Spring Enterprise, 2026-10-06](https://ftpdocs.broadcom.com/cadocs/0/TrueSource_Spring_Enterprise_Specific_Program_Documentation_2026_10_06.pdf)
- [TrueSource Trusted Artifacts, 2026-09-18](https://ftpdocs.broadcom.com/cadocs/0/TrueSource_Trusted_Artifacts_Specific_Program_Documentation_2026_09_18.pdf)
- 제품 설명: [Tanzu Platform 11.0](https://techdocs.broadcom.com/us/en/vmware-tanzu/platform/tanzu-platform/11-0/about-tnz-platform/index.html), [Tanzu Data Intelligence 11.0](https://techdocs.broadcom.com/us/en/vmware-tanzu/data-solutions/tanzu-data-intelligence/11-0/tdi/index.html), [TrueSource Data Services](https://www.broadcom.com/products/software/truesource/data-services), [TrueSource Spring Enterprise](https://techdocs.broadcom.com/us/en/truesource-software/platform/truesource-spring-enterprise/commercial/tse/index.html), [TrueSource Trusted Artifacts](https://techdocs.broadcom.com/us/en/truesource-software/platform/truesource-trusted-artifacts/commercial/trusted-artifacts/index.html), [Data Services Manager](https://techdocs.broadcom.com/us/en/vmware-cis/dsm/data-services-manager/9-1/getting-started-with-vmware-data-services-manager.html)
- [Tanzu Hub 설치 문서](https://techdocs.broadcom.com/us/en/vmware-tanzu/platform/tanzu-hub/11-0/tnz-hub/install-planning.html), [TrueSource Hub 기능 문서](https://techdocs.broadcom.com/us/en/truesource-software/platform/truesource-spring-enterprise/commercial/tse/hub-for-truesource-features-hub-for-truesource.html)