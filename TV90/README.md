# TV Retrô LDZ · 0.7

[Assistir no navegador ou instalar o PWA](https://ludezam.github.io/sinal/TV90/)

As três versões mostram chuvisco durante a sintonia. No Android, use **Menu → Atualizações** para consultar o GitHub a qualquer momento. A consulta automática ocorre ao abrir ou retomar o app, com intervalo de seis horas após cada consulta bem-sucedida. Se o arquivo mudou, o app baixa o APK correspondente, confere a integridade, o pacote, a assinatura e o código de versão. O usuário confirma a instalação pelo Android.

Para publicar uma atualização, aumente o versionCode e o versionName em compilar.ps1, compile os dois APKs com a mesma chave e substitua os arquivos acima e a cópia app-debug.apk. A consulta usa os APKs da branch main diretamente. Mantenha a chave de assinatura fora do repositório.

[Baixar para Android TV / Google TV](https://raw.githubusercontent.com/ludezam/sinal/main/TV90/TV90.apk) · [Baixar para celular Android](https://raw.githubusercontent.com/ludezam/sinal/main/TV90/TV-Retro-LDZ-Celular.apk)

Os nomes TV90.apk e app-debug.apk foram mantidos para preservar os links do Downloader. Ambos contêm a mesma versão para TV. O TV Retrô LDZ tem outro identificador de pacote e pode coexistir com o antigo TV 90.

![TV Retrô LDZ com a moldura de madeira](Capturas/Interior-1980.png)

Android TV 6 ou superior com WebView atualizado. Requer internet e acesso ao YouTube. Instalação de teste com assinatura de depuração.

## Assistir

- Use CH, cima e baixo ou digite 01 a 20. OK abre o menu. Em Canais há duas páginas. Continue descendo para chegar à segunda.
- Esquerda alterna os aparelhos e direita alterna tela cheia. O menu permite ajustar o cenário, relógio e enquadramento. Preencher amplia levemente nos aparelhos de tubo e pode cortar bordas.
- Play/Pausa retorna ao ponto atual da grade. O player do YouTube pode exibir textos ou legendas. O Android de alguns fabricantes mostra a barra de volume junto com a do app.
- Minha grade permite escolher as fontes do canal 20. A mistura intercala até dez entradas por canal selecionado e elimina vídeos repetidos.
- Zapping inteligente começa ligado. Antes de um minuto fora, o canal segue a programação. A partir de 60 segundos o retorno escolhe outro vídeo, evitando os mais recentes. Permanecer assistindo não aciona o zapping. Desative a opção para seguir a grade calculada pelo relógio. A grade inclui trechos, sobretudo nas compilações e entrevistas.
- Consulte [a lista de canais e vídeos](CANAIS.md). A seleção é manual e não garante disponibilidade, idioma ou adequação de todos os envios de terceiros. O player tenta outra entrada após erros de reprodução.

## Controle pelo celular

Na mesma rede privada, escolha Controle pelo celular. Leia o QR Code ou abra o endereço mostrado no navegador e digite os quatro dígitos. O código é de uso único, válido por dois minutos e até seis tentativas. A TV guarda um pareamento de cada vez. Um novo pareamento substitui o anterior. Esquecer celular revoga o acesso.

A comunicação usa HTTP local sem criptografia. Use apenas em rede confiável. O receptor funciona enquanto o app está em primeiro plano. Reabra a página no mesmo navegador, sem apagar os dados do site. Se o endereço IP mudar ou o navegador for trocado, será preciso parear novamente. Na primeira atualização do controle antigo, recarregue a página e faça o novo pareamento.

## Desenvolvimento

Os arquivos em catalogo contêm metadados e seleção dos canais. Execute node gerar.cjs para atualizar os assets após alterações, node check.cjs para testar e .\compilar.ps1 para compilar usando as ferramentas locais. O APK não contém os vídeos.

## Versão 0.6

A lista de canais agora segue a ordem temática de CANAIS.md. Em OK → Canais, desça a primeira coluna, continue na segunda e passe à página seguinte. Para avançar um número, use baixo ou direita. Para voltar um número, use cima ou esquerda. A seleção personalizada anterior é migrada na primeira abertura.

O relógio fica visível durante toda a programação e nos menus temáticos quando habilitado. Desligar entra em espera. OK ou o botão vermelho do celular volta à programação ao vivo. O QR Code na tela Controle pelo celular renova a cada dois minutos. O app tenta desativar as legendas selecionáveis do YouTube. Texto gravado no vídeo e sugestões do próprio player podem aparecer.


## Celular Android · 0.6

Use TV-Retro-LDZ-Celular.apk no telefone e TV90.apk na TV. As duas versões usam o mesmo catálogo. O celular é um reprodutor independente e não precisa estar conectado à TV. O controle pelo navegador continua disponível separadamente via QR Code.

- Segure o aparelho na horizontal. Toque para abrir o menu.
- Deslize para cima ou para baixo para mudar de canal, para a esquerda para trocar de aparelho e para a direita para alternar tela cheia.
- Em Canais, toque no programa ou deslize para mudar de página. Também há um botão de página no rodapé.
- Após Desligar, toque na tela para ligar novamente. Voltar em espera fecha a versão móvel.
- Compile com .\compilar.ps1 -Alvo celular na pasta do projeto. Sem argumentos, o script gera a versão de TV.

