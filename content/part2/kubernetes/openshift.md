---
title: "OpenShift 설치"
date: 2022-01-13T15:48:11+09:00
weight: 2
description: "vSphere에 OpenShift를 설치하는 과정입니다. DNS와 DHCP 준비, 템플릿 이미지, NGINX, NSX-T L4 구성부터 로그인 연동까지 순서대로 정리했습니다."
aliases: ["/openshift/", "/ko/openshift/"]
cover: /images/covers/openshift.jpg
tags: ["OpenShift", "Kubernetes", "LDAP", "vSphere"]
changed: "지원이 끝난 OpenShift 4.7 기준입니다. OpenShift SDN은 4.17에서 없어졌고, CronJob의 batch/v1beta1은 쿠버네티스 1.25부터 쓸 수 없어 batch/v1로 바꿔야 합니다."
lastmod: 2026-12-28T00:22:22+09:00
article_type: guide
versions: ["OpenShift 4.7"]
status: eos
---

{{< written >}}

## 1. Openshift
`OKD(예전 이름 오픈시프트 오리진, OpenShift Origin)`는 오픈시프트 온라인, 오픈시프트 데디케이티드, 오픈시프트 컨테이너 플랫폼에 사용되는 업스트림 커뮤니티 프로젝트이다. 도커 컨테이너 패키징 코어와 쿠버네티스 컨테이너 클러스터 관리 기능을 기반에 두고 개발된 오리진은 애플리케이션 수명 관리 기능과 데브옵스 도구를 통해 증강된다. 오리진은 오픈 소스 애플리케이션 컨테이너 플랫폼을 제공한다. 오리진 프로젝트의 모든 소스 코드는 깃허브에서 아파치 라이선스 (버전 2.0)을 통해 이용이 가능하다.

`오픈시프트 온라인(OpenShift Online)`은 레드햇의 퍼블릭 클라우드 애플리케이션 개발 및 호스팅 서비스이다. 온라인은 오리진 프로젝트 소스 코드의 버전 2를 제공하였으며, 아파치 라이선스 버전 2.0 하에서 이용이 가능하다. 온라인은 리소스 할당 기어(gear) 하에서 구동되는 미리 빌드된 카트리지를 통해 다양한 언어, 프레임워크 데이터베이스를 지원한다. 개발자들은 오픈시프트 카트리지 API를 통해 다른 언어, 데이터베이스, 구성 요소를 추가할 수 있다. 오픈시프트 3의 선호로 사용이 권장되지 않는다(deprecated).

`오픈시프트 데디케이티드(OpenShift Dedicated)`는 레드햇의 매니지드 프라이빗 클러스터 기능으로, 도커가 제공하는 애플리케이션 컨테이너의 코어를 기반으로 빌드되며 레드햇 엔터프라이즈 리눅스의 토대 위에 쿠버네티스가 제공하는 오케스트레이션 및 관리가 포함되어 있다. 아마존 웹 서비스(AWS)와 구글 클라우드 플랫폼(GCP) 마켓플레이스를 통해 이용이 가능하다.

`오픈시프트 컨테이너 플랫폼(OpenShift Container Platform)`은 레드햇의 사내(on-premises) 프라이빗 PaaS 제품으로, 도커가 제공하는 애플리케이션 컨테이너의 코어를 기반으로 빌드되며 레드햇 엔터프라이즈 리눅스의 토대 위에 쿠버네티스가 제공하는 오케스트레이션 및 관리가 포함되어 있다. (버전 4부터는 도커 대신 CRI-O를 쓴다.)

참고문헌  [Openshift ](https://ko.wikipedia.org/wiki/%EC%98%A4%ED%94%88%EC%8B%9C%ED%94%84%ED%8A%B8)

## 2. 사전구성
### 2.1. DNS 구성

|  Common  | Component Name | Cluster Name | BaseDomain | A Record |
| ------------------------- | -------------- | ------------ | ---------- | -------- |
|          | api | ocp | vcf.local | 10.10.107.254 |
|          | api-int| ocp | vcf.local | 10.10.107.254 |
|     *    | apps| ocp | vcf.local | 10.10.107.10 |
| console-openshift-console | apps| ocp | vcf.local | 10.10.107.10 |
|          | bootstrap| ocp | vcf.local | 10.10.107.10 |
|          | master1 | ocp | vcf.local | 10.10.107.11 |
|          | master2 | ocp | vcf.local | 10.10.107.12 |
|          | master3 | ocp | vcf.local | 10.10.107.13 |
|          | worker1 | ocp | vcf.local | 10.10.107.14 |
|          | worker2 | ocp | vcf.local | 10.10.107.15 |
|          | worker3 | ocp | vcf.local | 10.10.107.16 |

※ `*.apps`에는 80/443을 worker(라우터)로 보내 주는 L4 VIP 주소를 넣어야 한다. 표의 값은 당시 기록 그대로이다.

{{< figure src="/images/openshift/1-3.png" title="DNS 구성" >}}

### 2.2. DHCP 구성
DHCP 구성 - NSXT로 구성을 하였다.

{{< figure src="/images/openshift/1-4.png" title="DHCP 구성#1" >}}
{{< figure src="/images/openshift/1-5.png" title="DHCP 구성#2" >}}
{{< figure src="/images/openshift/1-6.png" title="DHCP 구성#3" >}}

## 3. 파일 다운로드

OC를 다운로드 하기 위해 redhat에 가입 하고 Login 필요

OC 다운로드 링크  [OC 다운로드 링크 ](https://console.redhat.com/openshift/install)

{{< figure src="/images/openshift/1-1.png" title="OC 다운로드#1" >}}
PullSecret을 저장해 둔다. {{< figure src="/images/openshift/1-2.png" title="OC 다운로드#2" >}}

압축을 해제 하고 환경변수를 별도로 구성하지 않게 /usr/local/bin 에다가 copy를 한다.
```shell
tar -xzvf openshift-client-linux.tar.gz

tar -xzvf openshift-install-linux.tar.gz

mv oc kubectl openshift-install /usr/local/bin

oc version

openshift-install version
```

sshkeygen을 생성 한다.
```shell
ssh-keygen -t ed25519 -N '' -f ~/.ssh/id_rsa
	
eval "$(ssh-agent -s)"

ssh-add ~/.ssh/id_rsa
```


## 4. vCenter 인증서 등록
```shell
openssl s_client -servername vcsa01.vcf.local -connect vcsa01.vcf.local:443 | openssl x509 | tee ca.crt

cp ca.crt /usr/local/share/ca-certificates/

update-ca-certificates
```


## 5. Temp Image

[RHCOS Download Link](https://mirror.openshift.com/pub/openshift-v4/dependencies/rhcos/latest/)

```shell
wget https://mirror.openshift.com/pub/openshift-v4/dependencies/rhcos/4.7/latest/rhcos-vmware.x86_64.ova
```
또는 아래와 같이 GUI에서 다운로드 받을 수 있다.

{{< figure src="/images/openshift/5-1.png" title="RHCOS OVA GUI 다운로드#1" >}}
{{< figure src="/images/openshift/5-2.png" title="RHCOS OVA GUI 다운로드#2" >}}
{{< figure src="/images/openshift/5-3.png" title="RHCOS OVA GUI 다운로드#3" >}}
{{< figure src="/images/openshift/5-4.png" title="RHCOS OVA GUI 다운로드#4" >}}

### 5.1. Temp 구성
{{< figure src="/images/openshift/5-5.png" title="vSphere Temp Upload#1" >}}
{{< figure src="/images/openshift/5-6.png" title="vSphere Temp Upload#2" >}}
{{< figure src="/images/openshift/5-7.png" title="vSphere Temp Upload#3" >}}
{{< figure src="/images/openshift/5-8.png" title="vSphere Temp Upload#4" >}}
{{< figure src="/images/openshift/5-9.png" title="vSphere Temp Upload#5" >}}
{{< figure src="/images/openshift/5-10.png" title="vSphere Temp Upload#6" >}}
{{< figure src="/images/openshift/5-11.png" title="vSphere Temp Upload#7" >}}
{{< figure src="/images/openshift/5-12.png" title="vSphere Temp Upload#8" >}}

## 6. OC Install
{{< admonition tip "install-config 구성" >}}

install-config.yaml 참조
```shell
apiVersion: v1
baseDomain: vcf.local
compute:
- architecture: amd64
  hyperthreading: Enabled
  name: worker
  platform: {}
  replicas: 3
controlPlane:
  architecture: amd64
  hyperthreading: Enabled
  name: master
  platform: {}
  replicas: 3
metadata:
  creationTimestamp: null
  name: ocp
networking:
  clusterNetwork:
  - cidr: 10.128.0.0/14
    hostPrefix: 23
  machineNetwork:
  - cidr: 10.10.107.0/24
  networkType: OpenShiftSDN
  serviceNetwork:
  - 172.30.0.0/16
platform:
  vsphere:
    cluster: CLUSTER01
    datacenter: DC01
    defaultDatastore: vsanDatastore
    network: LS-MGMT-10.10.107.x
    password: <직접-발급한-값>
    username: administrator@vsphere.local
    vcenter: vcsa01.vcf.local
fips: false
publish: External
pullSecret: 'full secret 넣어줘야함'
sshKey: |
  ssh-ed25519 AAAAC

```
※ VM을 직접 만들고 L4도 따로 두는 방식(UPI)이라 `apiVIP`, `ingressVIP`는 넣지 않는다. 이 값은 설치 프로그램이 VM까지 만들어 주는 방식(IPI)에서 쓴다.

ocp 실행
```shell
mkdir ocp
cp install-config.yaml ocp
openshift-install create install-config --dir=ocp
```
Manifest 변경
```shell
openshift-install create manifests --dir ocp

cd ~/ocp/openshift
rm -rf 99_openshift-cluster-api_master-*
rm -rf 99_openshift-cluster-api_worker-machineset-0.yaml

cd ~/ocp/manifests/

vi cluster-scheduler-02-config.yml

apiVersion: config.openshift.io/v1
kind: Scheduler
metadata:
  creationTimestamp: null
  name: cluster
spec:
  mastersSchedulable: false    ### true > false change
  policy:
    name: ""
status: {}
```
ignition 실행
```shell
cd ~
openshift-install create ignition-configs --dir ocp
cd ~/ocp
```
L4 VIP로 설정 필요
```shell
cat << EOF | tee append-bootstrap.ign
{
  "ignition": {
    "config": {
      "merge": [
        {
          "source": "http://10.10.107.254:8080/bootstrap.ign"
        }
      ] 
    },
    "version": "3.1.0"
  }
}
EOF
```
BASE64 실행
```shell
base64 -w0 append-bootstrap.ign > append-bootstrap.64
base64 -w0 master.ign > master.64
base64 -w0 worker.ign > worker.64
```
웹 구성에서 파일을 다운로드 할 수 있게 file 폴더 구성 후 ign을 복사 한다.
```shell
mkdir -p /usr/share/nginx/html/files
cp *.ign /usr/share/nginx/html/files/
chmod 644 /usr/share/nginx/html/files/*.ign
```
{{< /admonition >}}

## 7. NGINX

NGINX 설치
```shell
apt update && apt upgrade -y

## make로 설치
apt install gcc libpcre3 libpcre3-dev libssl-dev zlib1g-dev libgd-dev make -y

mkdir -p /var/tmp/src && cd /var/tmp/src
wget http://nginx.org/download/nginx-1.20.2.tar.gz
tar -xzf nginx-1.20.2.tar.gz
cd nginx-1.20.2

./configure --prefix=/var/www/html --sbin-path=/usr/sbin/nginx --conf-path=/etc/nginx/nginx.conf --http-log-path=/var/log/nginx/access.log --error-log-path=/var/log/nginx/error.log --with-pcre  --lock-path=/var/lock/nginx.lock --pid-path=/var/run/nginx.pid --with-http_ssl_module --with-http_image_filter_module=dynamic --modules-path=/etc/nginx/modules --with-http_v2_module --with-stream=dynamic --with-http_addition_module --with-http_mp4_module --with-stream

make
make install

vi /lib/systemd/system/nginx.service

[Unit]
Description=The NGINX HTTP and reverse proxy server
After=syslog.target network-online.target remote-fs.target nss-lookup.target
Wants=network-online.target
        
[Service]
Type=forking
PIDFile=/var/run/nginx.pid
ExecStartPre=/usr/sbin/nginx -t
ExecStart=/usr/sbin/nginx
ExecReload=/usr/sbin/nginx -s reload
ExecStop=/bin/kill -s QUIT $MAINPID
PrivateTmp=true
        
[Install]
WantedBy=multi-user.target

```
nginx.conf 설정 
```shell
## 아래 내용 추가
vi /etc/nginx/nginx.conf 

worker_processes auto;                    ## 추가  
error_log /var/log/nginx/error.log;       ## 추가
pid /run/nginx.pid;                       ## 추가

include /etc/nginx/stream.conf.d/*.conf;  ## 추가

events {                                  ## 없으면 nginx가 시작되지 않는다.
    worker_connections 1024;
}

http {
    include       mime.types;
    default_type  application/octet-stream;

    log_format  main  '$remote_addr - $remote_user [$time_local] "$request" '
                      '$status $body_bytes_sent "$http_referer" '
                      '"$http_user_agent" "$http_x_forwarded_for"';

    access_log  logs/access.log  main;

    sendfile        on;
    #tcp_nopush     on;

    #keepalive_timeout  0;
    keepalive_timeout  65;

    #gzip  on;

    server {
        listen       8081;
        server_name  localhost;

        location / {
            root   html;
            index  index.html index.htm;
        }

        error_page   500 502 503 504  /50x.html;
        location = /50x.html {
            root   html;
        }
    }
    include /etc/nginx/conf.d/*.conf;   ## 추가
}

```
웹 구성
```shell
mkdir -p /etc/nginx/conf.d /etc/nginx/stream.conf.d
cat << EOF | tee /etc/nginx/conf.d/openshift.conf
server {
    listen       8080;
    server_name  localhost;


    location / {
        root   /usr/share/nginx/html/files;
        autoindex on;
    }

    error_page   500 502 503 504  /50x.html;
    location = /50x.html {
        root   /usr/share/nginx/html;
    }

}
EOF

```
nginx 테스트 및 실행
```shell
nginx -t
systemctl restart nginx
systemctl enable nginx
```

{{< figure src="/images/openshift/7-1.png" title="NGINX 확인" >}}

## 8. Temp 이미지로 VM 구성
`Temp를 활용하여 bootstrap , master 3개 , worker 3개를 배포한다.`

{{< figure src="/images/openshift/8-1.png" title="Image 구성#1" >}}
{{< figure src="/images/openshift/8-2.png" title="Image 구성#2" >}}
{{< figure src="/images/openshift/8-3.png" title="Image 구성#3" >}}
base64로 변경한 값을 여기서 넣어 준다.
bootstrap : cat append-bootstrap.64 , 마스터 : cat master.64 , Worker : cat worker.64 의 값을 넣어 주면 됨
그리고 VM Options > Advanced > Configuration Parameters 에 disk.EnableUUID = TRUE 도 추가 해준다.
{{< figure src="/images/openshift/8-4.png" title="Image 구성#4" >}}

## 9. L4 구성
`L4장비가 없을 경우 / L4장비가 있을 경우를 생각해서 NGINX도 포함 시킴`

### 9.1. NSXT L4 구성
```shell
## 설명
ocp_8080 : jumphost (nginx에서 파일을 땡기기 위해 구성)

## 배포 완료 후 bootstrap은 삭제 해도 됨
ocp-master-and-boot-machine-22623 : bootstrap 및 master
ocp_master-and-boot-api-6443: bootstrap 및 master

## Openshift는 Route를사용 하기 때문에 설정
ocp_443, ocp_80 : master 및 worker
```
{{< figure src="/images/openshift/9-1.png" title="L4 구성#1" >}}
{{< figure src="/images/openshift/9-2.png" title="L4 구성#2" >}}

### 9.2. NGINX L4 구성
```shell

## LB 설정
cat << EOF | tee /etc/nginx/stream.conf.d/lb.conf

stream{
    upstream ocp_k8s_api {
        #round-robin;
        server 10.10.107.10:6443; #bootstrap
        server 10.10.107.11:6443; #master1
        server 10.10.107.12:6443; #master2
        server 10.10.107.13:6443; #master3
    }
    server {
        listen 6443;
        proxy_pass ocp_k8s_api;
    }


    upstream ocp_m_config {
        #round-robin;
        server 10.10.107.10:22623; #bootstrap
        server 10.10.107.11:22623; #master1
        server 10.10.107.12:22623; #master2
        server 10.10.107.13:22623; #master3
    }
    server {
        listen 22623;
        proxy_pass ocp_m_config;
    }

    upstream ocp_http {
        #round-robin;
        server 10.10.107.11:80; #master1
        server 10.10.107.12:80; #master2
        server 10.10.107.13:80; #master3
        server 10.10.107.14:80; #worker1
        server 10.10.107.15:80; #worker2
        server 10.10.107.16:80; #worker3
    }
    server{
        listen 80;
        proxy_pass ocp_http;
    }

    upstream ocp_https {
        #round-robin;
        server 10.10.107.11:443; #master1
        server 10.10.107.12:443; #master2
        server 10.10.107.13:443; #master3
        server 10.10.107.14:443; #worker1
        server 10.10.107.15:443; #worker2
        server 10.10.107.16:443; #worker3   
    }
    server{
        listen 443;
        proxy_pass ocp_https;
    }
}
EOF


## nginx restart

nginx -t
systemctl restart nginx
```
## 10. 완료 후 확인
```shell
## bootstrap 완료를 기다린 뒤 L4에서 bootstrap 제거
openshift-install wait-for bootstrap-complete --dir ~/ocp --log-level=info

export KUBECONFIG=<installation_directory>/auth/kubeconfig

예시
export KUBECONFIG=~/ocp/auth/kubeconfig

oc whoami

oc get clusterversion
```
{{< figure src="/images/openshift/10-1.png" title="완료#1" >}}

```shell
oc get clusteroperators

oc describe clusterversion

oc get clusterversion -o jsonpath='{.items[0].spec}{"\n"}'
```
{{< figure src="/images/openshift/10-2.png" title="완료#2" >}}
{{< figure src="/images/openshift/10-3.png" title="완료#3" >}}


## 11. New Worker Node Add
```shell
## PENDING 확인
kubectl get csr

## PENDING 확인 후 적용
oc adm certificate approve csr-bghmp csr-hd9x8 csr-hlngb
oc adm certificate approve csr-gpgv9 csr-n6lqm csr-zfws6 
```
{{< figure src="/images/openshift/11-1.png" title="worker Node 추가" >}}

## 12. 계정

Local 또는 AD을 통해 계정을 관리 할 수 있다.

### 12.1. Local 계정 생성

아래는 htpasswd를 사용 하는 방법의 대해서 구성 한다.

```shell
## 우분투
apt install apache2-utils -y

# 유저 정보
# htpasswd -Bbc htpasswd {username} '{password}'
$ htpasswd -Bbc htpasswd my1208 'Passw0rd'

cat htpasswd

oc --user=admin create secret generic htpasswd \
    --from-file=htpasswd -n openshift-config

oc get secret -n openshift-config
```
{{< figure src="/images/openshift/11-2.png" title="유저 추가" >}}
{{< figure src="/images/openshift/11-3.png" title="secret 확인" >}}

secret 추가
```shell
cat << EOF | tee oauth-config.yaml
# oauth-config.yaml
apiVersion: config.openshift.io/v1
kind: OAuth
metadata:
  name: cluster
spec:
  identityProviders:
  - name: Local Password
    mappingMethod: claim
    type: HTPasswd
    htpasswd:
      fileData:
        name: htpasswd
EOF

oc replace -f oauth-config.yaml

## shows current user
oc whoami

## shows cluster web console URL
oc whoami --show-console

## shows cluster API URL
oc whoami --show-server

## shows current OAuth token
oc whoami --show-token
```

{{< figure src="/images/openshift/11-4.png" title="GUI 접속#1" >}}
{{< figure src="/images/openshift/11-5.png" title="GUI 접속#2" >}}

### 12.2. AD 연동

LDAPS를 구성하기 위한 configmap 생성
```shell
oc create secret generic ldap-secret --from-literal=bindPassword=<LDAP-비밀번호> -n openshift-config
oc create configmap ca-config-map --from-file=ca.crt=/path/to/ca -n openshift-config
```
만약 LDAPS로 구성을 하지 않았으면 insecure: true, ca 항목을 삭제, url을 ldap으로 변경을 해주면 된다.

※ `identityProviders`는 목록 전체가 바뀐다. LDAP만 적으면 앞에서 만든 로컬 로그인(htpasswd)이 사라지므로 두 가지를 함께 적는다.

```shell
oc apply -n openshift-config -f - << EOF
apiVersion: config.openshift.io/v1
kind: OAuth
metadata:
  name: cluster
spec:
  identityProviders:
  - name: Local Password          ## 앞에서 만든 로컬 로그인을 그대로 둔다.
    mappingMethod: claim
    type: HTPasswd
    htpasswd:
      fileData:
        name: htpasswd
  - name: ldapidp
    mappingMethod: claim
    type: LDAP
    ldap:
      attributes:
        id:
        - dn
        email:
        - mail
        name:
        - sAMAccountName
        preferredUsername:
        - sAMAccountName
      bindDN: cn=administrator,cn=users,dc=tkg,dc=io
      bindPassword:
        name: ldap-secret
      ca:
        name: ca-config-map
      insecure: false
      url: "ldaps://tanzu-dns.tkg.io/ou=tanzu,dc=tkg,dc=io?sAMAccountName"
EOF
```

{{< figure src="/images/openshift/12-1.png" title="GUI 접속" >}}
 
 ### 12.3. 수동 GROUP-SYNC

 ```shell
 vi ldapsync.yaml

 # LDAP is case insensitive, but OpenShift is not, so all LDAP parameters have been converted to lower case as per https://access.redhat.com/solutions/3232051 (under "Case Sensitivity")
kind: LDAPSyncConfig
apiVersion: v1
url: ldaps://tanzu-dns.tkg.io:636
insecure: false
ca: "/data/cert/ldapserver.pem"                       ### ldaps 인증서의 실제 위치 / 파일
bindDN: cn=administrator,cn=users,dc=tkg,dc=io
bindPassword: "<직접-발급한-값>"
rfc2307:
    groupsQuery:
        baseDN: "ou=tanzu,dc=tkg,dc=io"
        scope: sub
        filter: (objectClass=group)
        derefAliases: never
        timeout: 0
        pageSize: 0
    groupUIDAttribute: dn
    groupNameAttributes: [ cn ]
    groupMembershipAttributes: [ member ]
    usersQuery:
        basedn: "ou=tanzu,dc=tkg,dc=io"
        scope: sub
        derefAliases: never
        pageSize: 0
    userUIDAttribute: dn
    userNameAttributes: [ sAMAccountName ]
    tolerateMemberNotFoundErrors: true
    tolerateMemberOutOfScopeErrors: true
    
## 적용전 제대로 받아오는지 확인을 한다.
oc adm groups sync --sync-config=ldapsync.yaml

## 확인이 끝나면 적용한다.
oc adm groups sync --sync-config=ldapsync.yaml --confirm

## 권한 설정
oc adm policy add-cluster-role-to-group cluster-admin tkg

## 권한 삭제
oc adm policy remove-cluster-role-from-group cluster-admin tkg

```

{{< figure src="/images/openshift/12-2.png" title="GROUP 확인 및 적용" >}}

### 12.4 CronJob Group-Sync

위에서 LDAP을 연동 하였다면 cm , secret 이 생성 된 것을 확인 할 수 있다.

```shell
## password 이름 확인
password=`oc get secret -n openshift-authentication | grep v4-0-config-user-idp-0 | awk '{print $1}'`
oc get secret -n openshift-authentication $password  -o jsonpath={.data}

## 인증서 이름 확인
ca=`oc get cm -n openshift-authentication | grep v4-0-config-user | awk '{print $1}'`
oc get cm -n openshift-authentication $ca -o jsonpath={.items[0].data} | awk '{print $1}'
```

그리고 계정 및 권한 설정을 해준다.
```shell
cat << EOF | tee ldap-sync-sa-clusterrole.yaml
kind: ServiceAccount
apiVersion: v1
metadata:
  name: ldap-group-syncer
  namespace: openshift-authentication
  labels:
    app: cronjob-ldap-group-sync

---
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: ldap-group-syncer
  labels:
    app: cronjob-ldap-group-sync
rules:
  - apiGroups:
      - ''
      - user.openshift.io
    resources:
      - groups
    verbs:
      - get
      - list
      - create
      - update

---
kind: ClusterRoleBinding
apiVersion: rbac.authorization.k8s.io/v1
metadata:
  name: ldap-group-syncer
  labels:
    app: cronjob-ldap-group-sync
subjects:
  - kind: ServiceAccount
    name: ldap-group-syncer
    namespace: openshift-authentication
roleRef:
  apiGroup: rbac.authorization.k8s.io
  kind: ClusterRole
  name: ldap-group-syncer
EOF
```

LDAP의 자동 Sync를 구성하기 위해 config-map 및 job 설정
whitelist / blacklist에는 사용자가 아니라 그룹의 distinguishedName을 넣는다. (예: ldapsearch에서 CN=tkg,OU=tanzu,DC=tkg,DC=io) 권한을 준 그룹(여기서는 tkg)은 꼭 whitelist에 있어야 한다. 동기화에서 빠지면 AD에서 나간 사람의 권한이 클러스터에 그대로 남는다. 만약 별도로 whitelist / blacklist가 필요 없으면 제거 해도 된다.

```shell
cat << EOF | tee ldap-sync-cm-cron.yaml
kind: ConfigMap
apiVersion: v1
metadata:
  name: ldap-group-syncer
  namespace: openshift-authentication
  labels:
    app: cronjob-ldap-group-sync
data:
  ldap-group-sync.yaml: |
    kind: LDAPSyncConfig
    apiVersion: v1
    url: ldaps://tanzu-dns.tkg.io
    bindDN: cn=administrator,cn=users,dc=tkg,dc=io
    bindPassword:
      file: "/etc/secrets/bindPassword"                   ## 위에서 설명한 secret, cronjob에서 voluemount 후 적용
    insecure: false
    ca: "/ldap-sync/ca/ca.crt"                            ## 위에서 설명한 configmap, cronjob에서 voluemount 후 적용
    rfc2307:
        groupsQuery:
            baseDN: "ou=tanzu,dc=tkg,dc=io"
            scope: sub
            derefAliases: never
            filter: (objectclass=group)
        groupUIDAttribute: dn
        groupNameAttributes: [ cn ]
        groupMembershipAttributes: [ member ]
        usersQuery:
            baseDN: "ou=tanzu,dc=tkg,dc=io"
            scope: sub
            derefAliases: never
            pageSize: 0
        userUIDAttribute: dn
        userNameAttributes: [ sAMAccountName ]
        tolerateMemberNotFoundErrors: true
        tolerateMemberOutOfScopeErrors: true
---
kind: ConfigMap
apiVersion: v1
metadata:
  name: ldap-group-syncer-whitelist
  namespace: openshift-authentication
  labels:
    app: cronjob-ldap-group-sync
data:
  whitelist.txt: |
    CN=tkg,OU=tanzu,DC=tkg,DC=io

---
kind: ConfigMap
apiVersion: v1
metadata:
  name: ldap-group-syncer-blacklist
  namespace: openshift-authentication
  labels:
    app: cronjob-ldap-group-sync
data:
  blacklist.txt: |
    CN=<제외할-그룹>,OU=tanzu,DC=tkg,DC=io

---
kind: CronJob
apiVersion: batch/v1beta1
metadata:
  name: ldap-group-syncer
  namespace: openshift-authentication
  labels:
    app: cronjob-ldap-group-sync
spec:
  schedule: "*/1 * * * *"
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 5
  failedJobsHistoryLimit: 5
  jobTemplate:
    metadata:
      labels:
        app: cronjob-ldap-group-sync
    spec:
      backoffLimit: 0
      template:
        metadata:
          labels:
            app: cronjob-ldap-group-sync
        spec:
          containers:
            - name: ldap-group-sync
              image: "registry.redhat.io/openshift4/ose-cli:v4.7"
              command:
                - "/bin/bash"
                - "-c"
                - oc adm groups sync --whitelist=/etc/whitelist/whitelist.txt --blacklist=/etc/blacklist/blacklist.txt --sync-config=/etc/config/ldap-group-sync.yaml --confirm
              volumeMounts:
                - mountPath: "/etc/blacklist"
                  name: "ldap-sync-volume-blacklist"
                - mountPath: "/etc/whitelist"
                  name: "ldap-sync-volume-whitelist"
                - mountPath: "/etc/config"
                  name: "ldap-sync-volume"
                - mountPath: "/etc/secrets"
                  name: "ldap-bind-password"
                - mountPath: "/ldap-sync/ca"
                  name: "ldap-sync-ca"
          volumes:
            - name: "ldap-sync-volume-blacklist"                  ## volumes을 모두 연결하여 assign
              configMap:
                name: "ldap-group-syncer-blacklist"
            - name: "ldap-sync-volume-whitelist"                  ## volumes을 모두 연결하여 assign
              configMap:
                name: "ldap-group-syncer-whitelist"           
            - name: "ldap-sync-volume"                            ## volumes을 모두 연결하여 assign
              configMap:
                name: "ldap-group-syncer"
            - name: "ldap-sync-ca"                                ## volumes을 모두 연결하여 assign
              configMap:
                name: "v4-0-config-user-idp-0-ca" 
            - name: "ldap-bind-password"                          ## volumes을 모두 연결하여 assign
              secret:
                secretName: "v4-0-config-user-idp-0-bind-password"
          restartPolicy: "Never"
          terminationGracePeriodSeconds: 30
          activeDeadlineSeconds: 500
          dnsPolicy: "ClusterFirst"
          serviceAccountName: "ldap-group-syncer"
          serviceAccount: "ldap-group-syncer"
EOF
```

아래와 같이 적용 해준다.
```shell
oc apply -f ldap-sync-sa-clusterrole.yaml
oc apply -f ldap-sync-cm-cron.yaml
```
이후에 자동으로 싱크가 되는 것을 알수 있다. 만약에 그룹을 추가 했는대 그 그룹만 막고 싶으면 blacklist, 또는 기존에 있는 것만 하고 자동 싱크 하고 싶으면 whitelist를 적용 하면된다. 
흠 생각에는 그냥 whitelist 방식으로만 적용하면 될 것으로 보인다. 만약에 모든 그룹을 자동 싱크 하겠다면 whitelist / blacklist는 필요 없다.

자동 싱크가 되었으면 해당하는 그룹에 권한을 준다.
```shell
## 권한 설정
oc adm policy add-cluster-role-to-group cluster-admin tkg

## 권한 삭제
oc adm policy remove-cluster-role-from-group cluster-admin tkg
```

{{< figure src="/images/openshift/12-3.png" title="자동 sync 구성 완료" >}}
