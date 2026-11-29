# Estágio de build: Maven e JDK 21. Os testes rodam à parte, antes da publicação.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# O pom.xml vem antes do código para reaproveitar as dependências em cache.
COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
RUN mvn -B -DskipTests package

# Estágio final: só o JRE 21 e o jar.
FROM eclipse-temurin:21-jre
WORKDIR /app

RUN useradd --system --no-create-home --shell /usr/sbin/nologin obrix

COPY --from=build /app/target/obrix-*.jar app.jar

# As datas são gravadas sem fuso e "hoje" é validado no servidor: em UTC, depois
# das 21h de Brasília, uma solicitação para hoje seria recusada como passada.
ENV TZ=America/Sao_Paulo

# Ajustes para uma instância de 512 MB e 0,1 CPU. TieredStopAtLevel=1 usa só o
# compilador rápido da JVM, o que encurta a subida. A variável pode ser trocada no
# ambiente de execução.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -XX:TieredStopAtLevel=1"

USER obrix

# Só documenta a porta padrão. A porta real vem da variável PORT (application.yml).
EXPOSE 8080

CMD ["java", "-jar", "app.jar"]
