---
title: "TAP과 Jenkins 연동"
date: 2023-06-25T11:12:22+09:00
weight: 4
description: "Tanzu Application Platform(TAP) 공급망의 소스 테스트를 Tekton 기본 구성 대신 Jenkins와 연동하는 방법과 결과를 정리했습니다."
aliases: ["/tap-jenkins/", "/ko/tap-jenkins/"]
cover: /images/covers/tap-jenkins.png
pic: jenkins
tags: ["Tanzu", "TAP", "Jenkins", "CI/CD"]
changed: "TAP 1.5.2 기준입니다. TAP 1.6부터 SOURCE_REVISION 형식이 달라져 Jenkinsfile에서 커밋을 잘라내는 부분을 바꿔야 합니다."
lastmod: 2026-12-26T10:48:34+09:00
article_type: integration
versions: ["TAP 1.5.2"]
status: archive
series: tap
series_order: 6
prerequisites: [/part2/tap/tanzu-application-platform, /part2/devops/jenkins]
error_codes:
  - symptom: "job-params에 넣은 값이 Jenkins로 전달되지 않음"
    fix: "Jenkins 작업에도 같은 이름의 파라미터를 추가합니다."
    anchor: "out-of-the-box-supply-chain-with-testing-on-jenkins-for-supply-chain-choreographer"
---

{{< written >}}

## Out of the Box Supply Chain with testing on Jenkins for Supply Chain Choreographer

기본적으로 TAP에서는 TEKTON을 사용하여 Source Testing을 제공 하고 있다. 하지만 별도로 Jenkins를 연동 해서 Source Testing을 진행 해보고 싶어 할 수 도 있을 거 같다. 

그래서 TAP에서는 Jenkins와 연동을 제공 하고 있다.

[with jenkins](https://techdocs.broadcom.com/us/en/vmware-tanzu/standalone-components/tanzu-application-platform/1-12/tap/scc-ootb-supply-chain-testing-with-jenkins.html)

사전구성으로 Build Cluster에 Out of the Box Supply Chain With Testing or Out of the Box Supply Chain With Testing and Scanning로 supply_chain 구성이 필요 하다.

사전에 Jenkins의 정보를 넣기 위해 Secret을 생성 해 준다.
```shell
cat << EOF | kubectl apply -f - -n tap-install
apiVersion: v1
kind: Secret
metadata:
  name: jenkins # secret name that will be referenced by the workload
type: Opaque
stringData:
  url: JENKINS-URL # target jenkins instance url
  username: USERNAME # jenkins username
  password: PASSWORD # jenkins password
  ca-cert: PEM-CA-CERT # (Optional) PEM encoded certificate
EOF
```
그리고 Out of the Box Jenkins를 사용하기 위해 Jenkin pipeline을 설정이 필요 합니다.

```shell
cat <<'EOF' | kubectl apply -f -
---
apiVersion: tekton.dev/v1beta1
kind: Pipeline
metadata:
  name: developer-defined-jenkins-tekton-pipeline
  namespace: tap-install # Workload와 같은 namespace
  labels:
    #! This label should be provided to the Workload so that
    #! the supply chain can find this pipeline
    apps.tanzu.vmware.com/pipeline: jenkins-pipeline
spec:
  results:
  - name: jenkins-job-url   #! To show the job URL on the
    #! Tanzu Application Platform GUI
    value: $(tasks.jenkins-task.results.jenkins-job-url)
  params:
  - name: source-url        #! Required
  - name: source-revision   #! Required
  - name: secret-name       #! Required
  - name: job-name          #! Required
  - name: job-params        #! Required
  tasks:
  #! Required: Include the built-in task that triggers the
  #! given job in Jenkins
  - name: jenkins-task
    taskRef:
      name: jenkins-task
      kind: ClusterTask
    params:
      - name: source-url
        value: $(params.source-url)
      - name: source-revision
        value: $(params.source-revision)
      - name: secret-name
        value: $(params.secret-name)
      - name: job-name
        value: $(params.job-name)
      - name: job-params
        value: $(params.job-params)
EOF 
```

Tekton pipeline은 아래와 같이 이루어 져 있다.

개발자는 아래와 같이 매개변수를 사용하여 Tekton pipeline을 생성 해야 합니다.

- source-url, required: 테스트할 소스 코드 전체가 담긴 .tar.gz 파일의 HTTP 주소 (공급망이 넣어 준다)
- source-revision, required: 테스트할 소스의 버전. 공급망이 "브랜치명/커밋 SHA" 형태로 넣어 준다.
- secret-name, required: Jenkins의 사용자 이름, 암호, 인증서(선택사항)가 포함된 Secret Name
- job-name, required: Jenkins에 설정한 Pipeline의 이름과 일치
- job-params, required: Workload에 작성 한 JSON 문자열로 인코딩된 키-값 쌍 목록 
   ** 여기에 작성 한 값이 JENKINS에 전달해야 되는거 같은대 안되는 거 같다. 개인적인 생각. 이렇게 동작하라고 사용 하는거 같은대.. 실제로 동작하지 않아 보임.
Tasks:
- jenkins-task, required: 설정된 ClusterTask중 Jenkins작업을 트리거 하기 위해 실행, kubectl get clustertask로 이름을 확인 할 수 있다.

그리고 아래와 같이 Jenkinsfile을 생성 해준다.
```shell
cat <<'EOF' > Jenkinsfile
#!/bin/env groovy

pipeline {
  agent {
    // Use an agent that is appropriate 
    // for your Jenkins installation. 
    // This is only an example
    kubernetes { 
      label 'maven'
    }
  }

  stages {
    stage('Checkout code') {
      steps {
        script {
          sourceUrl = params.SOURCE_REVISION
          indexSlash = sourceUrl.indexOf("/")
          revision = sourceUrl.substring(indexSlash + 1)
        }
        sh "git clone ${params.GIT_URL} target"
        dir("target") {
          sh "git checkout ${revision}"
        }
      }
    }

    stage('Maven test') {
      steps {
        container('maven') {
          dir("target") {
            // Example tests with maven
            sh "mvn clean test --no-transfer-progress"
          }
        }
      }
    }
  }
}
EOF 
```

다음 필드는 Jenkins 작업 정의에도 필요합니다.

- SOURCE_REVISION string
- GIT_URL string

Jenkins에 파라미터를 제공하기 위해 GIT_URL을 작성 해준다. 

※ 문서 기준으로 자동으로 전달 되는 값은 SOURCE_URL과 SOURCE_REVISION 뿐이고, GIT_URL은 job-params에 직접 넣는 값이다. 다만 1.5.2에서 해봤을 때는 job-params에 넣은 값도 JENKINS로 전달 되지 않는 것으로 보였다. 하여 Jenkins 작업에도 같은 이름의 파라미터를 추가 해주어야 한다.

이렇게 설정 한 후에 Workload를 실행을 하게 되면 실제적으로 Jenkins를 통해 소스테스트가 이루어지는 것을 확인 할 수 있다.
```shell
cat << 'EOF' | kubectl -n tap-install apply -f - --context $b
apiVersion: carto.run/v1alpha1
kind: Workload
metadata:
  labels:
    app.kubernetes.io/part-of: jenkins-tanzu-java-web-app
    apps.tanzu.vmware.com/has-tests: "true"
    apps.tanzu.vmware.com/workload-type: web
    tanzu.app.live.view: "true"
    tanzu.app.live.view.application.name: jenkins-tanzu-java-web-app
  name: jenkins-tanzu-java-web-app
spec:
  build:
    env:
    - name: BP_JVM_VERSION
      value: 17.*
  env:
  - name: JAVA_TOOL_OPTIONS
    value: >-
      -Dserver.port=8080
      -XX:MaxMetaspaceSize=589794K
      -XX:MaxDirectMemorySize=400M
      -XX:ReservedCodeCacheSize=240M
      -Dmanagement.endpoints.web.exposure.include=*
      -Dmanagement.endpoint.health.show-details=always
  params:
  - name: testing_pipeline_matching_labels
    value:
      apps.tanzu.vmware.com/pipeline: jenkins-pipeline
  - name: testing_pipeline_params
    value:
      job-name: tap-jenkins
      job-params: "[{\"name\":\"GIT_URL\",\"value\":\"https://gitlab.example.com/tanzu/jenkins-tanzu-java-web-app\"},{\"name\":\"GIT_BRANCH\",\"value\":\"main\"}]"
      secret-name: jenkins
  - name: scanning_source_policy
    value: sample-scan-policy
  - name: scanning_image_policy
    value: sample-scan-policy
  - name: gitops_server_address
    value: https://gitlab.example.com
  - name: gitops_repository_name
    value: jenkins-tanzu-java-web-app-gitops
  - name: gitops_repository_owner
    value: tanzu
  - name: gitops_branch
    value: main
  - name: gitops_user_name
    value: tanzu
  - name: gitops_user_email
    value: user@example.com
  - name: gitops_commit_message
    value: test_giops
  - name: gitops_ssh_secret
    value: git-https
  - name: gitops_server_kind
    value: gitlab
  - name: gitops_commit_branch
    value: "staging"
  - name: gitops_pull_request_title
    value: "ready for review"
  - name: gitops_pull_request_body
    value: "generated by supply chain"
  - name: debug
    value: "true"
  resources:
    requests:
      cpu: 300m
      memory: 500Mi
  source:
    git:
      ref:
       branch: main
      url: https://gitlab.example.com/tanzu/jenkins-tanzu-java-web-app
EOF
```
## RESULT
{{< figure src="/images/tap-jenkins/1-1.png" title="Jenkins에서 확인" >}}
{{< figure src="/images/tap-jenkins/1-2.png" title="TAP에서 Jenkins를 통해 배포 확인" >}}
