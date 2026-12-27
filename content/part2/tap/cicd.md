---
title: "TAP 공급망(Supply Chain)"
date: 2023-03-24T19:46:06+09:00
weight: 3
description: "Tanzu Application Platform(TAP) 공급망이 소스 변경부터 테스트, 이미지 빌드, 배포까지 이어지는 흐름을 설명합니다."
aliases: ["/cicd/", "/ko/cicd/"]
cover: /images/covers/cicd.png
tags: ["Tanzu", "TAP", "CI/CD"]
changed: "2023년 TAP 기준입니다. TAP 1.12부터 테스트와 보안 검사를 함께 하는 공급망의 기본 검사 방식이 Scan 2.0으로 바뀌었습니다."
lastmod: 2026-12-26T10:48:34+09:00
article_type: concept
series: tap
series_order: 5
---

{{< written >}}

## TANZU SUPPLYCHAIN
> 아래 내용은 기본적으로 VMWARE의 TAP솔루션을 알고 있다는 가정하에 작성을 하였습니다.

CI/CD는 (Continuous Integration/Continuous Delivery) 지속적인 통합 및 지속적인 배포입니다. 

예를 들어: 
1. 사용자는 IDE 환경 (IntelliJ or visual studio or eclipse)에서 소스코드를 수정 및 디버깅을 합니다. 
2. 이 후에 수정된 소스코드를 GIT에 PUSH를 합니다. 
3. JENKINS에서는 GIT에 수정된 소스를 Webhook 또는 Polling을 통해 변경을 감지 합니다.
4. JENKINS에서 수정된 코드를 통해 Docker Image를 생성을 합니다.
5. 생성된 Docker Image를 이미지 레포지토리에 업로드 합니다.
6. Docker Image가 변경이 되었기 때문에 CD를 위해 별도의 GIT Project에 변경된 이미지를 수정 합니다.
7. CD 솔루션을 통해 (ARGO 등) GIT이 변경이 되었으므로 컨테이너이미지를 업데이트 합니다.

* MANIFEST의 경우 HELM or KUSTOMIZATION or 각각 생성 할 수도 있습니다. 

> 1. JENKINS의 PIPELINE figure 1-1 와 같이 구성 할 수 있습니다. 
> 2. SLACK을 연동 후 원하는 문자로 알림을 받을 수 있습니다. figure 1-2

{{< figure src="/images/supplychain/1-1.png" title="1-1 JENKINS PIPELINE" >}}

{{< figure src="/images/supplychain/1-2.png" title="1-2 SLACK ALERT" >}}

위와 같이 JENKINS와 ARGO 를 통해 CI/CD를 구성 할 수 있습니다. 하지만 각각 구성하기 위해서는 JENKINS 그리고 ARGO의 대해서도 이해가 필요 합니다. 또한 K8S에 배포를 하기 위해서는 MANIFEST의 대해서도 이해가 필요 합니다. 가령 Deployment, statefulset, ingress 등등의 대해서도, 이해가 필요 하며 HELM 또는 KUSTOMIZATION을 사용한다면 해당 오픈소스의 대해서도 이해가 필요 합니다.

TANZU APPLICATION PLATFORM은 여러 이해가 필요 한부분을 workload.yaml을 구성하면 SUPPLYCHAIN을 통해 CI/CD 구성을 사용자가 각각 구성 할 필요 없이 제공을 하고 있습니다. 


[TANZU APPLICATION PLATFORM?](https://huntedhappy.github.io/tanzu-application-platform/)

[VMWARE TANZU TAP](https://techdocs.broadcom.com/us/en/vmware-tanzu/standalone-components/tanzu-application-platform/1-12/tap/overview.html)

{{< figure src="/images/supplychain/1-3.png" title="1-3 SUPPLYCHAIN" >}}

기본적으로 하나의 클러스터에 3가지중 하나의 SUPPLYCHAIN을 제공 하고 있습니다. DEFAULT의 경우 위의 설명 드린 대로 사용자는 workload.yaml을 적절하게 작성을 하게 되면 CI/CD가 동작 합니다. 

아래 그림과 같이 workload.yaml 실행을 통해 supplychain이 순차적으로 동작을 하게 됩니다.
{{< figure src="/images/supplychain/1-4.png" title="1-4 SUPPLYCHAIN" >}}

GUI에서 확인을 해보면 아래와 같습니다. 
{{< figure src="/images/supplychain/1-5.png" title="1-5 SUPPLYCHAIN" >}}

그리고 두번째의 경우는 추가적으로 TEKTON을 통해 소스코드를 테스팅 할 수 있습니다. 
그리고 마지막의 경우는 GRYPE을 통해 소스 및 이미지에 보안 취약점이 있는지 확인을 합니다.

GUI에서 확인을 해보면 아래와 같이 취약점에 대해서 확인 할 수 있습니다.
{{< figure src="/images/supplychain/1-6.png" title="1-6 SUPPLYCHAIN" >}}

> 하지만 위에서 설명 드린 대로 하나의 클러스터에는 3가지중 하나만 사용을 할 수 있습니다. 추가적인 supplychain을 구성 하고 싶을수도 있을 것입니다. 동일한 서비스의 대해서 빠르게 개발을 위해 BASIC으로 구성을 하고 싶을 것이며, QA/STAGING은 소스/이미지에 보안취약점이 있는지 잘 생성을 했는지 확인을 하고 싶을 것입니다. 물론 클러스터를 분리해서 구성 할 수도 있을 것입니다. 하지만 리소스 부족으로 분리를 할 수 없을 경우 하나의 클러스터에 모두 구성이 필요할수도 있을수 있습니다. 만약 그런 상황이 발생하면 3개중에 하나의 supplychain만 사용이 가능하기 때문에 한가지를 선택 해야 합니다. 그렇기 때문에 supplychain을 추가 하는 방법이 필요 할 수 있습니다. 

아래와 같이 기본적으로 제공 하고 있습니다. 
{{< figure src="/images/supplychain/1-7.png" title="1-7 SUPPLYCHAIN" >}}


{{< admonition tip "SUPPLYCHAIN ADD" >}}
```shell
cat << 'EOF' > basic_supply_chain.yaml
#@ load("@ytt:data", "data")
#@ load("@ytt:assert", "assert")

#@ data.values.registry.server or assert.fail("missing registry.server")
#@ data.values.registry.repository or assert.fail("missing registry.repository")


---
apiVersion: carto.run/v1alpha1
kind: ClusterSupplyChain
metadata:
  name: source-to-url-with-custom-support
spec:
  resources:
  - name: source-provider
    params:
      - name: serviceAccount
        value: #@ data.values.service_account
      - name: gitImplementation
        value: #@ data.values.git_implementation
    templateRef:
      kind: ClusterSourceTemplate
      name: source-template
  - name: image-provider
    params:
    - name: serviceAccount
      value: #@ data.values.service_account
    - name: registry
      value:
        ca_cert_data: ""
        repository: #@ data.values.registry.repository
        server: #@ data.values.registry.server
    - default: default
      name: clusterBuilder
    - default: ./Dockerfile
      name: dockerfile
    - default: ./
      name: docker_build_context
    sources:
    - name: source
      resource: source-provider
    templateRef:
      kind: ClusterImageTemplate
      options:
      - name: kpack-template
        selector:
          matchFields:
          - key: spec.params[?(@.name=="dockerfile")]
            operator: DoesNotExist
      - name: kaniko-template
        selector:
          matchFields:
          - key: spec.params[?(@.name=="dockerfile")]
            operator: Exists
  - images:
    - name: image
      resource: image-provider
    name: config-provider
    params:
    - name: serviceAccount
      value: #@ data.values.service_account
    templateRef:
      kind: ClusterConfigTemplate
      name: convention-template
  - configs:
    - name: config
      resource: config-provider
    name: app-config
    templateRef:
      kind: ClusterConfigTemplate
      options:
      - name: config-template
        selector:
          matchLabels:
            apps.tanzu.vmware.com/workload-type: web
      - name: server-template
        selector:
          matchLabels:
            apps.tanzu.vmware.com/workload-type: server
      - name: worker-template
        selector:
          matchLabels:
            apps.tanzu.vmware.com/workload-type: worker
  - configs:
    - name: app_def
      resource: app-config
    name: service-bindings
    templateRef:
      kind: ClusterConfigTemplate
      name: service-bindings
  - configs:
    - name: app_def
      resource: service-bindings
    name: api-descriptors
    templateRef:
      kind: ClusterConfigTemplate
      name: api-descriptors
  - configs:
    - name: config
      resource: api-descriptors
    name: config-writer
    params:
    - default: default
      name: serviceAccount
    - name: registry
      value:
        ca_cert_data: ""
        repository: #@ data.values.registry.repository
        server: #@ data.values.registry.server
    templateRef:
      kind: ClusterTemplate
      name: config-writer-template
  - name: deliverable
    params:
    - name: registry
      value:
        ca_cert_data: ""
        repository: #@ data.values.registry.repository
        server: #@ data.values.registry.server
    templateRef:
      kind: ClusterTemplate
      name: external-deliverable-template
  selector:
    apps.tanzu.vmware.com/custom: "true"
  selectorMatchExpressions:
  - key: apps.tanzu.vmware.com/workload-type
    operator: In
    values:
    - web
    - server
    - worker
EOF

 ytt -f basic_supply_chain.yaml -v registry.repository=tap/supply_chain -v registry.server=harbor-infra.example.com -v service_account=default -v git_implementation=go-git | kubectl apply -f -
```
{{< /admonition >}}

위와 같이 추가하게 되면 별도로 SUPPLYCHAIN이 추가 된 것을 확인 할 수 있다. 
{{< figure src="/images/supplychain/1-8.png" title="1-8 SUPPLYCHAIN" >}}


그리고 아래와 같이 다른 workload.yaml과는 다른 SUPPLYCHAIN이 등록 된 것을 확인 할 수 있습니다. 
{{< figure src="/images/supplychain/1-9.png" title="1-9 SUPPLYCHAIN" >}}
