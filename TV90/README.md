# TV 90 para Android TV

App Android TV simples que abre `https://tv90.com.br/tv/` em tela cheia. A barra final evita o redirecionamento do endereço sem barra para HTTP. O site mostra um QR code/código de pareamento e aguarda o celular conectado.

## Compilar

Requisitos: Android Studio recente, JDK 17 e Android SDK Platform 34. Abra esta pasta no Android Studio, aguarde a sincronização do Gradle e use **Build > Build Bundle(s) / APK(s) > Build APK(s)**. Ou compile no terminal com `gradlew.bat assembleDebug`. O APK de debug aparecerá em `app/build/outputs/apk/debug/app-debug.apk`.

O projeto usa Android Gradle Plugin 8.7.3 e Kotlin 2.0.21. A máquina tem JDK, Android SDK Platform 34 e Build Tools locais. Se o Gradle não estiver instalado no Android Studio, ele pode ser obtido ao sincronizar o projeto.

## Instalar na TV

Em Android TV/Google TV, habilite as opções de desenvolvedor e a depuração pela rede/ADB; depois instale `app-debug.apk` por ADB ou copie o APK para a TV e abra-o usando um instalador de APK. Em algumas TVs, a instalação por fontes desconhecidas precisa ser permitida para o app instalador usado.

O app aparece como **TV 90** na tela inicial da TV. É necessária conexão à internet. O controle remoto pode usar voltar para retornar dentro do site; na página inicial, voltar recarrega `tv90.com.br/tv`.

## Limite de compatibilidade

Este projeto é para TVs com Android TV ou Google TV. TVs Samsung Tizen, LG webOS e Roku exigem um app próprio para cada plataforma.
## Arquivos publicados

- `app-debug.apk`: APK de depuração pronto para instalação por sideload em Android TV/Google TV.
- `preview/tv90-icon.png`: prévia do ícone do app.
- `app/src/main/res/drawable-nodpi/tv90_banner.png`: banner Android TV de 640×360.
- `preview/tv90-pairing-screen-redacted.png`: captura da tela de pareamento com QR e código ocultos.
