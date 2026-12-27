---
title: "NSX-T와 Ansible"
date: 2022-01-19T09:27:33+09:00
weight: 3
description: "Ansible로 NSX-T를 자동 구성하는 방법입니다. 파이썬과 OVF Tool 설치, NSX-T Ansible 모듈 준비, 실행 순서를 정리했습니다."
aliases: ["/nsxt/", "/ko/nsxt/"]
cover: /images/covers/nsxt.png
tags: ["NSX", "Ansible", "VMware"]
changed: "NSX-T 3.1은 지원이 끝난 버전이며, 4.0부터 제품 이름은 VMware NSX입니다. VMware의 NSX-T용 Ansible 저장소도 2026년 1월에 보관 처리되었습니다."
lastmod: 2026-12-28T00:22:22+09:00
article_type: guide
versions: ["NSX-T 3.1"]
status: eos
error_codes:
  - symptom: "ovftool -v를 실행하면 오류가 남"
    fix: "dnf install libnsl로 라이브러리를 설치합니다."
    anchor: "24-ansible-실행"
---

{{< written >}}

## 1. Ansible을 통한 NSXT 구성
NSXT를 Ansible로 구성.

Ansible의 대한 보충 설명을 할 수 있으면 추후에 진행 하기로 하고 우선 설정의 대해서 설명을 먼저 하겠다.

먼저.. 이 부분을 블로그로 쓰는게 맞을까라는 고민을 좀 했다. 

이유는 우선 Ansible로 구성이 되어 있기 때문에 코드가 들어가 있다. 그래서 NSXT Ansible Module을 다운로드 받고 나서 필요한 부분을 추가해서 썼다.

## 2. 설치

### 2.1. 파이썬 설치

```shell
yum update -y

## OS 버전에 맞는 것 하나만 설치한다.
## CentOS/RHEL 7
rpm -Uvh https://dl.fedoraproject.org/pub/epel/epel-release-latest-7.noarch.rpm

## CentOS/RHEL 8
rpm -Uvh https://dl.fedoraproject.org/pub/epel/epel-release-latest-8.noarch.rpm

yum install epel-release yum-utils python3-pip -y

pip3 install --upgrade pip setuptools ansible pyvmomi requests ruamel.yaml

dnf install libnsl -y
```

파이썬을 설치 후 버전을 변경 하고 싶으면 아래 처럼 구성
```shell
## 주의: /usr/bin/python을 지우지 않는다. CentOS/RHEL 7의 yum이 이 파일을 쓰므로 지우거나 python3로 바꾸면 yum이 동작하지 않을 수 있다.
## CentOS/RHEL 7에서는 아래 변경을 하지 않고 python3 명령을 그대로 쓴다. 아래는 CentOS/RHEL 8에서만 한다.
## 아래까지 입력하고 TAB 키를 누르면 설치되어 있는 버전을 확인 할 수 있다.
sudo update-alternatives --install /usr/bin/python python /usr/bin/python
```
{{< figure src="/images/nsxt/1-1.png" title="파이썬 버전 확인" >}}

```shell
sudo update-alternatives --install /usr/bin/python python /usr/bin/python2.7 1
sudo update-alternatives --install /usr/bin/python python /usr/bin/python3.8 2

sudo update-alternatives --config python
```
{{< figure src="/images/nsxt/1-2.png" title="파이썬 버전 선택" >}}


### 2.2. OVF Tool
OVF Tool 다운로드

[OVF Tool 다운로드 링크](https://developer.broadcom.com/tools/open-virtualization-format-ovf-tool/latest)

{{< figure src="/images/nsxt/1-3.png" title="원하는 버전으로 다운로드 받는다." >}}

### 2.3. NSXT Ansible Download

제공한 버전은 3.1 기준으로 구성을 하였다.

{{< figure src="/images/nsxt/1-4.png" title="원하는 버전으로 다운로드 받는다." >}}

### 2.4. Ansible 실행
```shell
ovftool -v ## 에러가 나오면 dnf install libnsl 설치
ansible-playbook 01_deploy_first_node.yml -vvv
```
{{< figure src="/images/nsxt/1-5.png" title="에러 발생시 dnf install libnsl 설치." >}}

### 2.5. Github

VMware의 원본 저장소를 받으면 된다.

이 글을 쓸 때는 여기에 vars 폴더와 00 ~ 10 번 실행 파일, answerfile.yml을 추가해서 썼다. 추가한 파일은 공개하지 않으므로, 원본의 `tests/playbooks` 예제를 참고해서 만든다.

코드를 하나 하나 설명을 하기에는.. 좀 벅찬 느낌이 든다.

```shell
git clone https://github.com/vmware-archive/ansible-for-nsxt
cd ansible-for-nsxt
## 첫 번째 NSX Manager 설치 예제: tests/playbooks/topologies/deploy_nsx_cluster/01_deploy_first_node.yml
## 예제의 값을 내 환경에 맞게 고친 뒤 2.4의 ansible-playbook을 실행한다.
```
