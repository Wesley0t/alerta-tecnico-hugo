# Sincronização Automática com Planilha no Google Drive

O **AlertaTécnico** espelha automaticamente todas as notificações criadas, editadas e excluídas — além do resumo acumulado por técnico — diretamente em uma **Planilha Google** salva no seu Google Drive.

## Passo a passo (leva ~2 minutos)

1. **Crie ou abra a planilha no Google Drive** (ex.: acesse `https://sheets.new` e dê o nome `AlertaTécnico — Laser Internet`).
2. No menu superior da planilha, clique em **Extensões → Apps Script**.
3. Apague o código padrão e cole todo o conteúdo do arquivo [`Code.gs`](./Code.gs).
4. *(Opcional, recomendado)* Defina uma senha qualquer em `var WEBHOOK_SECRET = 'sua-chave-secreta';` na primeira linha configurável do script.
5. Clique em **Salvar** (ícone de disquete) e depois em **Implantar → Nova implantação**:
   - **Tipo:** `App da Web`
   - **Executar como:** `Eu` (sua conta Google)
   - **Quem pode acessar:** `Qualquer pessoa`
   - Clique em **Implantar** e autorize o acesso à própria planilha.
6. Copie a **URL do app da Web** gerada (`https://script.google.com/macros/s/.../exec`).
7. Configure as variáveis de ambiente:
   - **Local (`.env`):**
     ```env
     GOOGLE_SHEETS_WEBHOOK_URL=https://script.google.com/macros/s/.../exec
     GOOGLE_SHEETS_WEBHOOK_SECRET=sua-chave-secreta
     ```
   - **Vercel (Settings → Environment Variables):** adicione as mesmas duas variáveis e faça redeploy.
8. Acesse a aba **Administração** no AlertaTécnico e clique em **Sincronizar Planilha Agora** para enviar imediatamente todo o histórico já existente. A partir daí, cada novo alerta, edição ou exclusão será salvo automaticamente na planilha!

## Abas criadas automaticamente na planilha

- **`Alertas`**: `ID`, `Data do Ocorrido`, `Data da Notificação`, `Profissional`, `Cargo`, `Alerta Nº`, `Total Acumulado`, `ID da OS`, `Descrição do Ocorrido`, `Registrado Por`, `E-mail Operador`, `Criado Em`.
- **`Resumo por Técnico`**: `ID`, `Profissional`, `Cargo`, `Status`, `Total de Alertas`, `Nível` (`Regular`, `Atenção`, `Crítico`), `Última Notificação`.
