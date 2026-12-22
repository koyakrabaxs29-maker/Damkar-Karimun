# [Oultra29] Runner uji LanguageSwitcher.vue
$ErrorActionPreference = "Stop"
Set-Location "D:\Aplikasi\Damkar-Karimun\web-admin"
$Spec = "src\components\__tests__\LanguageSwitcher.languagechange.spec.ts"
node --experimental-strip-types --test $Spec
npx vue-tsc --noEmit
npm run build