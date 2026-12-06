@echo off
cd /d "%~dp0"

echo ============================================
echo   个人导航页 - 一键部署到 Cloudflare
echo ============================================
echo.
echo 正在打包上传，稍等十几秒...
echo.

call npx wrangler deploy

echo.
echo ============================================
echo 部署结束。
echo 主地址：https://mhzun.top
echo 备用地址：https://my-nav.1828763805.workers.dev
echo ============================================
echo.
pause
