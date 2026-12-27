---
title: "Jenkins"
date: 2021-12-31T20:49:26+09:00
weight: 2
description: "Jenkins를 VM에 설치하고 SSL 인증서와 NGINX로 HTTPS를 구성한 뒤 Slack 알림을 연동하는 과정을 정리했습니다."
aliases: ["/jenkins/", "/ko/jenkins/"]
cover: /images/covers/jenkins.png
tags: ["Jenkins", "CI/CD", "NGINX", "Slack"]
changed: "Jenkins 2.319.1 기준입니다. 지금은 Java 21 이상과 새 저장소 키(jenkins.io-2026.key)가 필요하고, 설정은 /etc/default/jenkins 대신 systemctl edit jenkins로 합니다. --httpsCertificate와 --httpsPrivateKey 옵션은 없어졌고 --httpsKeyStore를 씁니다."
lastmod: 2026-12-28T00:22:22+09:00
article_type: guide
versions: ["Jenkins 2.319.1"]
status: archive
---

{{< written >}}

## Jenkins?
Jenkins는 아무래도 많이 사용하는 CI/CD 일것이다. 우선 컨테이너 환경에서 CI를 구성하기 위해서 Jenkins를 구성 하였고, 클러스터가 많은 환경에서도 접근을 할 수 있게 (물론 컨테이너로 구성을 해도 되나. 굳이 컨테이너로 구성할 필요성이 있나 싶어 별도의 VM으로 구성)
VM형태로 설치를 하였다.

{{< admonition tip "CI/CD" >}}
CI/CD는 애플리케이션 개발 단계를 자동화하여 애플리케이션을 보다 짧은 주기로 고객에게 제공한다. 
CI (Continuous Integration) CI를 통해 개발자들은 코드 변경사항을 공유 브랜치로 다시 병합하는 작업을 더욱 수월하게 자주 수행 할 수 있다.
CD (Continuous Delivery || Continuous Deploy) 두용어는 상호 교환적으로 사용됨.
* Continuous Delivery의 경우 코드 변경 , 병합으로부터 Production에 적합한 빌드를 제공하여 모든 단계에 테스트 및 릴리스를 자동화한다.
* Continuous Deploy는 어플리케이션을 프로덕션으로 릴리스 작업을 자동화
{{< /admonition >}}

{{< figure src="/images/jenkins/0-1.png" title="CICD" >}}

참고 문헌 [Redhat ](https://www.redhat.com/ko/topics/devops/what-is-ci-cd)

## 1. 설치
{{< admonition example "Jenkins Install" >}}
JAVA Install
```shell
apt update && apt upgrade 

sudo apt search openjdk

sudo apt install openjdk-11-jdk -y

java --version
```
Jenkins Install
```shell
wget -q -O - https://pkg.jenkins.io/debian-stable/jenkins.io.key | sudo apt-key add -
sudo sh -c 'echo deb https://pkg.jenkins.io/debian-stable binary/ > /etc/apt/sources.list.d/jenkins.list'

sudo apt update -y
sudo apt install jenkins -y

systemctl restart jenkins
systemctl enable jenkins
```
패스워드 확인
```shell
cat /var/lib/jenkins/secrets/initialAdminPassword
```
{{< /admonition >}}

### 1.1. 설치 완료
{{< figure src="/images/jenkins/1-1.png" title="접속 화면 #1" >}}
{{< figure src="/images/jenkins/1-2.png" title="접속 화면 #2" >}}
{{< figure src="/images/jenkins/1-3.png" title="접속 화면 #3" >}}

## 2. SSL 설정
인증서 설치, [root.sh](/files/root.sh).

{{< admonition example "Jenkins SSL 구성" >}}
인증서 생성
```shell
mkdir -p /data/cert
cd /data/cert
export domain=jenkins.tkg.io
```
root.sh에 있는 파일 내용을 복사해서 shell 실행
```shell
. root.sh
```
인증서 권한 변경
```shell
chmod 700 /data/cert
chmod 600 /data/cert/yourdomain.com.cert
chmod 600 /data/cert/yourdomain.com.key
chown -R jenkins:jenkins /data/cert
```
Jenkins 파일 변경
```shell
vi /etc/default/jenkins

HTTP_PORT=8080             ### ---> 이부분을 찾아서 아래 부분을 채워 넣어주자.
HTTP_PORT_DISABLE=-1       ### HTTP DISABLE
HTTPS_CERT=/data/cert/yourdomain.com.cert      ### 인증서
HTTPS_KEY=/data/cert/yourdomain.com.key        ### KEY

### args 마지막 줄에 --httpPort=$HTTP_PORT_DISABLE 부터 뒤쪽을 채워서 넣어준다.
JENKINS_ARGS="--webroot=/var/cache/$NAME/war --httpPort=$HTTP_PORT --httpPort=$HTTP_PORT_DISABLE --httpsPort=$HTTP_PORT --httpsCertificate=$HTTPS_CERT --httpsPrivateKey=$HTTPS_KEY"

### jenkins restart
systemctl restart jenkins
```
{{< /admonition >}}
### 2.1. 설치 완료
{{< figure src="/images/jenkins/2-1.png" title="HTTPS 접속 화면 #1" >}}

### 2.2. NGINX로 HTTPS 구성
{{< admonition example "NGINX PROXY 구성" >}}
NGINX 가상 서버 구성
```shell
vi  /etc/nginx/sites-available/jenkins

server {
    server_name jenkins.tkg.io;

    location / {
        proxy_pass_header Server;
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_pass https://127.0.0.1:8080;
        proxy_redirect default;    ## proxy_pass 보다 아래에 있어야 한다.
    }

    listen 443 ssl;
    ssl_certificate /data/cert/yourdomain.com.crt;
    ssl_certificate_key /data/cert/yourdomain.com.key;
    ssl_client_certificate /data/cert/ca.crt;
}

server {
    if ($host = jenkins.tkg.io) {
        return 301 https://$host$request_uri;
    } # managed by Certbot

    listen 80;
    server_name jenkins.tkg.io;
    return 404; # managed by Certbot
}
```
symbolic link 연결
```shell
 cd /etc/nginx/sites-enabled

 ln -s  /etc/nginx/sites-available/jenkins .

 nginx -t && systemctl reload nginx
```
{{< /admonition >}}
{{< figure src="/images/jenkins/2-2.png" title="NGINX로 연결 후 HTTPS 접속 화면 #1" >}}
## 3. SLACK 연동
SLACK을 연동하여 메시지를 받을 수 있게 구성을 한다.

### 3.1. SLACK 설정
{{< figure src="/images/jenkins/3-1.png" title="SLACK 접속" >}}

APP 등록
{{< figure src="/images/jenkins/3-2.png" title="SLACK APP 추가#1" >}}
{{< figure src="/images/jenkins/3-3.png" title="SLACK APP 추가#2" >}}
{{< figure src="/images/jenkins/3-4.png" title="SLACK APP 추가#3" >}}
{{< figure src="/images/jenkins/3-5.png" title="SLACK APP 추가#4" >}}

위에 내용까지 설정을 하면 Jenkins를 어떻게 설정하라고 나오는대 좀 오래 되었나보다. 요즘에 변경된 부분의 대해서 설정 하는 방법을 나열한다.

### 3.2. JENKINS 설정
{{< figure src="/images/jenkins/3-6.png" title="Jenkins Slack Plugin 설치#1" >}}
{{< figure src="/images/jenkins/3-7.png" title="Jenkins Slack Plugin 설치#2" >}}
{{< figure src="/images/jenkins/3-8.png" title="Jenkins Slack Plugin 설치#3" >}}
{{< figure src="/images/jenkins/3-9.png" title="Jenkins Slack 설정#1" >}}
{{< figure src="/images/jenkins/3-10.png" title="Jenkins Slack 설정#2" >}}
{{< figure src="/images/jenkins/3-11.png" title="Jenkins Slack Credentials 설정" >}}
{{< figure src="/images/jenkins/3-12.png" title="Jenkins Slack 설정 테스트" >}}
