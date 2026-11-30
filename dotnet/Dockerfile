# Build with the SDK image, run on the smaller ASP.NET runtime image.
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
COPY FaableAuthApi.csproj .
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
COPY --from=build /app .
ENV PORT=8000
EXPOSE 8000
# The base image's non-root user
USER $APP_UID
ENTRYPOINT ["dotnet", "FaableAuthApi.dll"]
