FROM node:24-alpine
WORKDIR /app
COPY --chown=node:node . .
RUN mkdir -p /home/node/tournaments && chown node:node /home/node/tournaments
USER node
ENV PORT=8787
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD node -e "fetch('http://127.0.0.1:8787/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "server.cjs"]
