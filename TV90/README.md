# TV Retrô LDZ · 1.0

![Banner da TV Retrô LDZ](assets/banner-pwa.jpg)

Os APKs e o PWA usam o novo ícone de TV com antena. O banner também aparece no menu web e na tela inicial da Android TV.

[Assistir no navegador ou instalar o PWA](https://ludezam.github.io/sinal/TV90/)

As três versões mostram chuvisco durante a sintonia. No Android, use **Menu → Atualizações** para consultar o GitHub a qualquer momento. A consulta automática ocorre ao abrir ou retomar o app, com intervalo de seis horas após cada consulta bem-sucedida. Se o arquivo mudou, o app baixa o APK correspondente, confere a integridade, o pacote, a assinatura e o código de versão. O usuário confirma a instalação pelo Android.

Para publicar uma atualização, aumente o versionCode e o versionName em compilar.ps1, compile os dois APKs com a mesma chave e substitua os arquivos acima e a cópia app-debug.apk. A consulta usa os APKs da branch main diretamente. Mantenha a chave de assinatura fora do repositório.

[Baixar para Android TV / Google TV](https://raw.githubusercontent.com/ludezam/sinal/main/TV90/TV90.apk) · [Baixar para celular Android](https://raw.githubusercontent.com/ludezam/sinal/main/TV90/TV-Retro-LDZ-Celular.apk)

Os nomes TV90.apk e app-debug.apk foram mantidos para preservar os links do Downloader. Ambos contêm a mesma versão para TV. O TV Retrô LDZ tem outro identificador de pacote e pode coexistir com o antigo TV 90.

![TV Retrô LDZ com a moldura de madeira](Capturas/Interior-1980.png)

Android TV 6 ou superior com WebView atualizado. Requer internet e acesso ao YouTube. Instalação de teste com assinatura de depuração.

## Canal 20 • Novelas

A partir de 22/12/2026, cada novela avança um capítulo por dia pelo horário de Brasília. Ao chegar ao último capítulo disponível em sequência, volta ao primeiro. A seleção é por data, independentemente de quando cada aparelho sintonizar. O zapping aleatório fica desativado neste canal.

| Horário previsto | Novela | Capítulos na grade |
|---|---|---|
| 09h | Pantanal (1990) | 20 |
| 10h | Chiquititas (1997) | 152 |
| 11h | A Escrava Isaura | 58 |
| 12h | Dona Beija | 78 |
| 13h | Prova de Amor | 54 |
| 14h | Éramos Seis | 185 |
| 15h | Xica da Silva | 19 |
| 16h | Caminhos do Coração | 80 |
| 17h | A Usurpadora | 55 |
| 18h | A História de Ana Raio e Zé Trovão | 257 |
| 19h | Vidas Opostas | 240 |
| 20h | Canavial de Paixões | 40 |
| 21h | Mandacaru | 190 |
| 22h | Chamas da Vida | 253 |
| 23h | Ribeirão do Tempo | 126 |

Um capítulo longo adia o próximo até terminar. O intervalo exibe os próximos horários. Na madrugada, as reprises começam à 1h, 3h, 5h e 7h. As faixas das 0h, 2h, 4h, 6h e 8h mostram a programação. As quatro novelas reprisadas mudam a cada dia.

Se o YouTube informar que o vídeo está indisponível, o canal mostra a grade até o horário seguinte. O número de capítulos indica a sequência cadastrada e pode ser menor que a duração original da novela.

## Atualizar a programação sem recompilar

Edite [assets/canais.json](assets/canais.json) na branch main. O arquivo é uma lista ordenada. Acrescente um item no final, separando-o do anterior por vírgula. Exemplo de canal com dois vídeos do catálogo atual:

```json
["Entrevistas", [
  ["QikSxYd7zxU", 5459, "Jô Soares"],
  ["gpPUsXyqh3s", 6123, "Ayrton Senna"]
]]
```

Cada vídeo usa o identificador do YouTube, a duração em segundos e o título. A duração posiciona a entrada na programação simulada. A reprodução segue até o fim real. Use um quarto número somente para trechos, como comerciais e vinhetas. Nesse caso o quarto número é o início em segundos e o segundo é a duração do trecho.

Use nomes únicos e pelo menos um vídeo por canal. O catálogo aceita até 99 canais e 1 MiB. O app insere Minha programação no canal 0. Na grade atual, o próximo canal acrescentado será o 22.

Os APKs consultam o arquivo ao iniciar. Para conferir na hora, use Menu → Atualizações → Atualizar programação. No PWA, reabra a página ou escolha Menu → Atualizar programação. Se a consulta falhar, a última grade válida continua disponível. A reprodução precisa de internet. Recarregue a página do controle remoto para ver uma lista alterada.

## Assistir

- Use CH, cima e baixo ou digite o número do canal. OK abre o menu. Cada página mostra até dez canais.
- Esquerda alterna os aparelhos e direita alterna tela cheia. O menu permite ajustar o cenário, relógio e enquadramento. Preencher amplia levemente nos aparelhos de tubo e pode cortar bordas.
- Play/Pausa retorna ao ponto atual da grade. O player do YouTube pode exibir textos ou legendas. O Android de alguns fabricantes mostra a barra de volume junto com a do app.
- Minha grade permite escolher as fontes do canal 0. A mistura intercala até dez entradas por canal selecionado e elimina vídeos repetidos.
- Zapping inteligente começa ligado. Antes de um minuto fora, o canal segue a programação. A partir de 60 segundos o retorno escolhe outro vídeo, evitando os mais recentes. Permanecer assistindo não aciona o zapping. Desative a opção para seguir a grade calculada pelo relógio. A grade mantém trechos apenas nos canais de intervalos e comerciais.
- Consulte [a lista de canais e vídeos](CANAIS.md). A seleção é manual e não garante disponibilidade, idioma ou adequação de todos os envios de terceiros. O player tenta outra entrada após erros de reprodução.

## Controle pelo celular

Na mesma rede privada, escolha Controle pelo celular. Leia o QR Code ou abra o endereço mostrado no navegador e digite os quatro dígitos. O código é de uso único, válido por dois minutos e até seis tentativas. A TV guarda um pareamento de cada vez. Um novo pareamento substitui o anterior. Esquecer celular revoga o acesso.

A comunicação usa HTTP local sem criptografia. Use apenas em rede confiável. O receptor funciona enquanto o app está em primeiro plano. Reabra a página no mesmo navegador, sem apagar os dados do site. Se o endereço IP mudar ou o navegador for trocado, será preciso parear novamente. Na primeira atualização do controle antigo, recarregue a página e faça o novo pareamento.

## Desenvolvimento

O comando node gerar.cjs reconstrói a grade a partir de catalogo e sobrescreve alterações feitas diretamente em assets/canais.json. Para atualizar só a programação publicada, edite o arquivo em assets diretamente. Use node check.cjs, node tests/catalog.cjs e node tests/snow.cjs para testar a grade de referência.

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

