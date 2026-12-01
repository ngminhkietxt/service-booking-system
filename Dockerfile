# Giai đoạn 1: build giao diện Angular
FROM node:24-alpine AS web
WORKDIR /client
COPY BookingSystem.Web/ClientApp/package*.json ./
RUN npm install
COPY BookingSystem.Web/ClientApp/ ./
RUN npx ng build

# Giai đoạn 2: build API .NET
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish BookingSystem.Web/BookingSystem.Web.csproj -c Release -o /app/publish

# Giai đoạn 3: gộp lại để chạy
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app/publish .
COPY --from=web /client/dist/ClientApp/browser ./wwwroot
ENV ASPNETCORE_ENVIRONMENT=Production
ENTRYPOINT ["dotnet", "BookingSystem.Web.dll"]