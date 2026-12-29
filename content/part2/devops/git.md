---
title: "GitLab 설치(2,000명 구조)"
date: 2024-02-14T22:43:06+09:00
weight: 1
description: "사용자 2,000명 규모의 GitLab 참조 구조를 설치하는 방법입니다. PostgreSQL, Redis, Gitaly, 애플리케이션 서버를 나누어 구성하는 설정을 순서대로 정리했습니다."
aliases: ["/git/", "/ko/git/"]
cover: /images/covers/git.png
pic: gitlab
tags: ["GitLab", "PostgreSQL", "Redis", "MinIO"]
changed: "GitLab 16.8.1 기준입니다. GitLab 18.0부터 git_data_dirs 설정이 없어져 그대로 쓸 수 없습니다. MinIO 공개 저장소는 2026년 4월에 보관 처리되어 더는 관리되지 않습니다."
lastmod: 2026-12-28T00:22:22+09:00
article_type: guide
versions: ["GitLab 16.8.1"]
status: archive
---

{{< written >}}

## 1. GitLab 접속 유저별 아키텍쳐
GitLab은 1000명 2000명 3000명 5000명 10,000명 25,000명 50,000명 구성을 제공하고 있다. 여기서는 2000명정도 유저가 있을 경우 GIT을 배포 하는 방법에 대해서 설명하고자 한다.


2000 유저 구조에서는 고가용성을 제공하고 있지 않기 때문에 모든 Components에 대해서 고가용성을 가져가고 싶다면 3000 유저 이상의 구조로 가져가면 좋을거 같다.
그래도 고가용성이 필요하고 3000 유저의 아키텍쳐가 부담이라면 [3K 아키텍처](https://docs.gitlab.com/ee/administration/reference_architectures/3k_users.html#supported-modifications-for-lower-user-counts-ha)를 축소된 고가용성으로 구성 할 수 있다. 

여기서는 2000 유저의 대한 GitLab Install을 설정 할 예정이다.

구성도는 GitLab에서 아래와 같이 제공 하고 있다. 

{{< figure src="/images/GitLab/1-1.png" title="단일 서버 구성도(1,000명 이하)" >}}

> * Target Load: API: 40 RPS, Web: 4 RPS, Git (Pull): 4 RPS, Git (Push): 1 RPS
> * High Availability: No. For a highly-available environment, you can follow a modified 3K reference architecture.
> * Estimated Costs: See cost table
> * Cloud Native Hybrid: Yes
> * Unsure which Reference Architecture to use? Go to this guide for more info.

|     Service     | Nodes   | Configuration          | GCP            | AWS        | AZURE  |
| --------------- | :-----: | -------------          | ---            | ---        | -----  |
| Load balancer  |	  1     | 2 vCPU, 1.8 GB memory  |	n1-highcpu-2  |	c5.large   | F2s v2 |
| PostgreSQL 	  |   1     | 2 vCPU, 7.5 GB memory  | 	n1-standard-2 | m5.large   | D2s v3 |
| Redis 	      |   1     | 1 vCPU, 3.75 GB memory | 	n1-standard-1 | m5.large   | D2s v3 |
| Gitaly 	      |   1     | 4 vCPU, 15 GB memory  |	n1-standard-4 | m5.xlarge  | D4s v3 |
| Sidekiq 	      |   1     | 4 vCPU, 15 GB memory   |	n1-standard-4 | m5.xlarge  | D4s v3 |
| GitLab Rails   |   2     | 8 vCPU, 7.2 GB memory  | 	n1-highcpu-8  |	c5.2xlarge | F8s v2 |
| Monitoring node |   1	    | 2 vCPU, 1.8 GB memory  | 	n1-highcpu-2  |	c5.large   | F2s v2 |
| Object storage |   -     | - 	                 |-               |	-          |	-   |


{{< figure src="/images/GitLab/1-2.png" title="2,000명 구성도" >}}

|     Service     | Platform   | IP                             |
| --------------- | :-----:    | -------------                  |
| Load balancer  |	  AVI      | AVI Clustering                 |
| PostgreSQL 	  |   UBUNTU   | 10.10.126.123                 |
| Redis 	      |   UBUNTU   | 10.10.126.120                 |
| Gitaly 	      |   UBUNTU   | 10.10.126.129                 |
| Sidekiq 	      |   UBUNTU   | 10.10.126.132,10.10.126.133  |
| GitLab Rails   |   UBUNTU   | 10.10.126.132,10.10.126.133  |
| Object storage |   MINIO(UBUNTU)    | MINIO Clustering                |

위와 같이 설정.

* #### POSTGRESQL을 아래와 같이 설정 한다.
```shell
## postgresql에 사용할 패스워드를 hash로 생성 한다.
sudo gitlab-ctl pg-password-md5 gitlab

Enter password:
Confirm password:

## 생성된 HASH값
<생성된-HASH값>

* 아래 파일을 수정한다.
vim /etc/gitlab/gitlab.rb

# Disable all components except PostgreSQL related ones
roles(['postgres_role'])

# Set the network addresses that the exporters used for monitoring will listen on
node_exporter['listen_address'] = '0.0.0.0:9100'
postgres_exporter['listen_address'] = '0.0.0.0:9187'
postgres_exporter['dbname'] = 'gitlabhq_production'
postgres_exporter['password'] = '<생성된-HASH값>' ## << ADD

# Set the PostgreSQL address and port
postgresql['listen_address'] = '0.0.0.0'
postgresql['port'] = 5432

# Replace POSTGRESQL_PASSWORD_HASH with a generated md5 value
postgresql['sql_user_password'] = '<생성된-HASH값>' ## << ADD

# Replace APPLICATION_SERVER_IP_BLOCK with the CIDR address of the application node
postgresql['trust_auth_cidr_addresses'] = %w(127.0.0.1/32 10.10.126.0/24)

# Prevent database migrations from running on upgrade automatically
gitlab_rails['auto_migrate'] = false

## 저장 완료 후 아래 명령어를 통해 GitLab을 재 설정 해준다.
gitlab-ctl reconfigure

## 완료 후 DB 테이블을 확인 할 수 있다.
## 또는 아래 명령어를 입력 하면
sudo gitlab-rake gitlab:db:decomposition:connection_status

## 아래와 같이 나오는 것을 확인 할 수 있다.
GitLab database already running on two connections
```

* #### REDIS을 아래와 같이 설정 한다.
```shell

* 아래 파일을 수정한다.
vim /etc/gitlab/gitlab.rb

## Enable Redis
roles(["redis_master_role"])

redis['bind'] = '0.0.0.0'
redis['port'] = 6379
redis['password'] = 'SECRET_PASSWORD_HERE'

gitlab_rails['enable'] = false

# Set the network addresses that the exporters used for monitoring will listen on
node_exporter['listen_address'] = '0.0.0.0:9100'
redis_exporter['listen_address'] = '0.0.0.0:9121'
redis_exporter['flags'] = {
      'redis.addr' => 'redis://0.0.0.0:6379',
      'redis.password' => 'SECRET_PASSWORD_HERE',
}

## 저장 후 적용
gitlab-ctl reconfigure

```

{{< figure src="/images/GitLab/1-3.png" title="REDIS 상태 확인" >}}

#### Gitaly는 레파지토리에 RPC기반의 빠른 읽기/쓰기를 가능하게 해준다.
* #### Gitaly을 아래와 같이 설정 한다.


```shell
# Avoid running unnecessary services on the Gitaly server
postgresql['enable'] = false
redis['enable'] = false
nginx['enable'] = false
puma['enable'] = false
sidekiq['enable'] = false
gitlab_workhorse['enable'] = false
prometheus['enable'] = false
alertmanager['enable'] = false
gitlab_exporter['enable'] = false
gitlab_kas['enable'] = false

# Prevent database migrations from running on upgrade automatically
gitlab_rails['auto_migrate'] = false

# Configure the gitlab-shell API callback URL. Without this, `git push` will
# fail. This can be your 'front door' GitLab URL or an internal load
# balancer.
gitlab_rails['internal_api_url'] = 'https://gitlab.example.com'

# Gitaly
gitaly['enable'] = true

# The secret token is used for authentication callbacks from Gitaly to the GitLab internal API.
# This must match the respective value in GitLab Rails application setup.
gitlab_shell['secret_token'] = 'shellsecret'

# Set the network addresses that the exporters used for monitoring will listen on
node_exporter['listen_address'] = '0.0.0.0:9100'

gitaly['configuration'] = {
   # ...
   #
   # Make Gitaly accept connections on all network interfaces. You must use
   # firewalls to restrict access to this address/port.
   # Comment out following line if you only want to support TLS connections
   listen_addr: '0.0.0.0:8075',
   prometheus_listen_addr: '0.0.0.0:9236',
   # Gitaly Auth Token
   # Should be the same as praefect_internal_token
   auth: {
      # ...
      #
      # Gitaly's authentication token is used to authenticate gRPC requests to Gitaly. This must match
      # the respective value in GitLab Rails application setup.
      token: 'gitalysecret',
   },
   # Gitaly Pack-objects cache
   # Recommended to be enabled for improved performance but can notably increase disk I/O
   # Refer to https://docs.gitlab.com/ee/administration/gitaly/configure_gitaly.html#pack-objects-cache for more info
   pack_objects_cache: {
      # ...
      enabled: true,
   },
   storage: [
      {
         name: 'default',
         path: '/var/opt/gitlab/git-data',
      },
   ],
}

## 저장 후 적용
gitlab-ctl reconfigure

```

* #### Rails & Sidekiq 을 아래와 같이 설정 한다.

```shell
vi /etc/gitlab/gitlab.rb

external_url 'https://gitlab.example.com'

# Gitaly and GitLab use two shared secrets for authentication, one to authenticate gRPC requests
# to Gitaly, and a second for authentication callbacks from GitLab-Shell to the GitLab internal API.
# The following two values must be the same as their respective values
# of the Gitaly setup
gitlab_rails['gitaly_token'] = 'gitalysecret'
gitlab_shell['secret_token'] = 'shellsecret'

git_data_dirs({
  'default' => { 'gitaly_address' => 'tcp://10.10.126.129:8075' },
})

## Disable components that will not be on the GitLab application server
roles(['application_role', 'sidekiq_role'])
gitaly['enable'] = false

## PostgreSQL connection details
gitlab_rails['db_adapter'] = 'postgresql'
gitlab_rails['db_encoding'] = 'unicode'
gitlab_rails['db_host'] = '10.10.126.123' # IP/hostname of database server
gitlab_rails['db_password'] = 'Password'

## Redis connection details
gitlab_rails['redis_port'] = '6379'
gitlab_rails['redis_host'] = '10.10.126.120' # IP/hostname of Redis server
gitlab_rails['redis_password'] = 'SECRET_PASSWORD_HERE' # REDIS 서버의 redis['password']와 같은 값

## Prevent database migrations from running on upgrade automatically
gitlab_rails['auto_migrate'] = false

# Set the network addresses that the exporters used for monitoring will listen on
node_exporter['listen_address'] = '0.0.0.0:9100'
gitlab_workhorse['prometheus_listen_addr'] = '0.0.0.0:9229'
puma['listen'] = '0.0.0.0'

# Sidekiq
sidekiq['enable'] = true
sidekiq['listen_address'] = "0.0.0.0"

# Configure Sidekiq with 4 workers and 20 max concurrency
sidekiq['max_concurrency'] = 20
sidekiq['queue_groups'] = ['*'] * 4

# Add the monitoring node's IP address to the monitoring whitelist and allow it to
# scrape the NGINX metrics. Replace placeholder `monitoring.gitlab.example.com` with
# the address and/or subnets gathered from the monitoring node
gitlab_rails['monitoring_whitelist'] = ['10.10.0.0/16', '127.0.0.0/8']
nginx['status']['options']['allow'] = ['10.10.0.0/16', '127.0.0.0/8']

# Object Storage
## This is an example for configuring Object Storage on GCP
## Replace this config with your chosen Object Storage provider as desired
gitlab_rails['object_store']['enabled'] = true
gitlab_rails['object_store']['connection'] = {
  'provider' => 'AWS',
  'endpoint' => 'https://minio-volumes.example.com',
  'path_style' => true,
  'aws_access_key_id' => 'minioadmin',
  'aws_secret_access_key' => '',
  'region' => 'us-west'
}

gitlab_rails['object_store']['objects']['artifacts']['bucket'] = "artifacts"
gitlab_rails['object_store']['objects']['external_diffs']['bucket'] = "external-diffs"
gitlab_rails['object_store']['objects']['lfs']['bucket'] = "lfs"
gitlab_rails['object_store']['objects']['uploads']['bucket'] = "uploads"
gitlab_rails['object_store']['objects']['packages']['bucket'] = "packages"
gitlab_rails['object_store']['objects']['dependency_proxy']['bucket'] = "dependency-proxy"
gitlab_rails['object_store']['objects']['terraform_state']['bucket'] = "terraform-state"


#### END 
######################################################################
sudo touch /etc/gitlab/skip-auto-reconfigure

gitlab-ctl reconfigure
gitlab-ctl restart
gitlab-ctl status

## DB 마이그레이션 
sudo gitlab-rake gitlab:db:configure

## 첫 번째 서버가 완료 되면 암호화 키 파일을 두 번째 서버로 복사한다. (첫 번째 서버에서 실행)
## 서버마다 키가 다르면 CI 변수, 2단계 인증처럼 암호화해 저장한 값을 읽지 못한다.
scp /etc/gitlab/gitlab-secrets.json root@<두번째-서버-IP>:/etc/gitlab/gitlab-secrets.json

## 그 다음 두 번째 서버에서 재 설정 한다.
gitlab-ctl reconfigure
```

###### 설정이 완료 되면 Gitaly Host에서 아래 명령어를 통해 정상 여부를 확인 할 수 있다.
```shell
sudo /opt/gitlab/embedded/bin/gitaly check /var/opt/gitlab/gitaly/config.toml
```

{{< figure src="/images/GitLab/1-4.png" title="상태 확인" >}}

##### * 처음 접속 하면 root 패스워드를 변경하라고 나온 후 패스워드를 변경하면 접속 할 수 있다.

{{< figure src="/images/GitLab/1-5.png" title="접속" >}}


## 2. MINIO에 저장 확인

> * 아래와 같이 MINIO 오브젝트 스토리지에 저장 된 것을 확인 할 수 있다.

##### * 프로젝트 생성
{{< figure src="/images/GitLab/2-1.png" title="프로젝트 생성" >}}

##### * 이슈 생성
{{< figure src="/images/GitLab/2-2.png" title="이슈 생성" >}}
{{< figure src="/images/GitLab/2-3.png" title="이슈 생성" >}}
{{< figure src="/images/GitLab/2-4.png" title="MINIO 업로드 확인" >}}
