# Usa uma imagem oficial do Node.js, versão Alpine (mais leve)
FROM node:25-alpine

# Define o diretório de trabalho
WORKDIR /app

# Copia os arquivos de configuração de pacotes
COPY package.json package-lock.json* ./

# Instala as dependências
RUN npm install

# Copia o restante do código
COPY . .

# Roda o build de produção do Next.js
RUN npm run build

# Expõe a porta do frontend
EXPOSE 80

ENV PORT 80
ENV HOSTNAME "0.0.0.0"

# Comando para iniciar a aplicação Next.js
CMD ["npm", "start"]
