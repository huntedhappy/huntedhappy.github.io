---
title: "WordPress와 NGINX 설치"
weight: 3
description: "Ubuntu에 NGINX, PHP, MariaDB를 설치하고 WordPress를 올리는 과정을 명령어 순서대로 정리했습니다."
aliases: ["/wordpress/", "/ko/wordpress/"]
cover: /images/covers/wordpress.jpg
tags: ["WordPress", "NGINX", "PHP", "MariaDB"]
changed: "글에 나온 NGINX 저장소(ppa:ondrej/nginx)와 MariaDB 10.4 미러 주소는 열리지 않고, PHP 저장소(ppa:ondrej/php)도 갱신이 멈췄습니다. PHP 8.0과 MariaDB 10.4는 지원이 끝났으니 새로 설치할 때는 지원 중인 버전을 쓰세요."
lastmod: 2026-12-26T10:48:34+09:00
article_type: guide
versions: ["PHP 8.0", "MariaDB 10.4"]
status: eos
---

{{< written >}}

NGINX를 사용하여 WORDPRESS를 설치

## 1. NGINX 설치
{{< admonition tip "설치" >}}
#### NGINX 설치
```shell
sudo add-apt-repository ppa:ondrej/nginx -y
sudo apt-get update
sudo apt-get dist-upgrade -y
sudo apt-get install nginx -y

nginx -v
```
#### PHP 설치
```shell
sudo add-apt-repository ppa:ondrej/php -y
sudo apt-get update
sudo apt-get install php8.0-fpm php8.0-common php8.0-mysql \
php8.0-xml php8.0-xmlrpc php8.0-curl php8.0-gd \
php8.0-imagick php8.0-cli php8.0-dev php8.0-imap \
php8.0-mbstring php8.0-opcache php8.0-redis \
php8.0-soap php8.0-zip -y

php-fpm8.0 -v
```

#### NGINX 구성
```shell
cat << EOF | tee /etc/nginx/sites-available/wordpress.tkg.io
server {
    listen 80;

    server_name wordpress.tkg.io;

    access_log /var/log/nginx/access.log;
    error_log /var/log/nginx/error.log;

    root /var/www/html;
    index index.php;

    client_max_body_size 64m;

    location / {
        try_files \$uri \$uri/ /index.php?\$args;
    }

    location ~ \.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.0-fpm.sock;
    }
}
EOF

rm -rf /etc/nginx/sites-available/default
rm -rf /etc/nginx/sites-enabled/default

## Symbolic Link
sudo ln -s /etc/nginx/sites-available/wordpress.tkg.io /etc/nginx/sites-enabled/wordpress.tkg.io

sed -i -E "s#(font/woff2[[:space:]]+)woff;#\1woff2;#" /etc/nginx/mime.types

## Validation Check
nginx -t

## Nginx Reload
nginx -s reload
```

#### PHP 파일 수정
```shell
sed -i -e "s/upload_max_filesize = 2M/upload_max_filesize = 64M/g" /etc/php/8.0/fpm/php.ini

sed -i -e "s/post_max_size = 8M/post_max_size = 64M/g" /etc/php/8.0/fpm/php.ini

sudo php-fpm8.0 -t
sudo systemctl restart php8.0-fpm
```
#### MARIADB 설치
```shell
sudo apt-get install software-properties-common
sudo apt-key adv --fetch-keys 'https://mariadb.org/mariadb_release_signing_key.asc'
sudo add-apt-repository 'deb [arch=amd64,arm64,ppc64el] http://mirrors.up.pt/pub/mariadb/repo/10.4/ubuntu focal main'
sudo apt-get install mariadb-server -y
```
#### MARIADB PASSWORD 변경
```shell
mysql -u root -e 'create database wordpress character set utf8; grant all privileges on wordpress.* to 'root'@'localhost' identified by "WordPress!234"; flush privileges;'
```

#### WordPress 설치
```shell
mkdir /wordpress
cd /wordpress && wget http://wordpress.org/latest.tar.gz && tar -xzf /wordpress/latest.tar.gz -C /wordpress --strip-components 1

```
#### WordPress 설정
```shell
cp /wordpress/wp-config-sample.php /wordpress/wp-config.php
sed -i -e "s/database_name_here/wordpress/g" /wordpress/wp-config.php
sed -i -e "s/username_here/root/g" /wordpress/wp-config.php
sed -i -e "s/password_here/WordPress\!234/g" /wordpress/wp-config.php

cp -R /wordpress/* /var/www/html/
rm -f /var/www/html/latest.tar.gz
chown -R www-data:www-data /var/www/html
```
{{< /admonition >}}

### 완료 화면

{{< figure src="/images/wordpress/1-1.png" title="wordpress-install" >}}
