ssh root@sunday-runday.com 'cd www.sunday-runday.com && git pull && docker compose up -d --build --remove-orphans && docker image prune -f'
