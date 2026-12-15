import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from "@nestjs/config";
import { GraphQLModule } from "@nestjs/graphql";
import { ApolloDriver } from '@nestjs/apollo';
import { AppResolver } from './app.resolver';
import { ComponentsModule } from './components/components.module';
import { DatabaseModule } from './database/database.module';
import { T } from './libs/types/common';


@Module({
  imports: [
    ConfigModule.forRoot(),
    GraphQLModule.forRoot(
      {
        driver: ApolloDriver,
        autoSchemaFile: true,
        playground: true,
        uploads: false,
        formatError: (error: T) => {
          const graphQLFormattedError = {
            code: error?.extensions?.code,
            message:
              error?.extensions?.originalError?.message ||
              error?.extensions?.exception?.response?.message ||
              error?.extensions?.exception?.message ||
              error?.message,
          };
          console.log('GRAPHQL GLOBAL ERROR:', graphQLFormattedError);
          return graphQLFormattedError;
        },
      }),
    ComponentsModule,
    DatabaseModule
  ],
  controllers: [AppController],
  providers: [AppService, AppResolver],
})
export class AppModule { }
