package com.example.cw.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.headers.Header;
import io.swagger.v3.oas.models.responses.ApiResponse;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI eCommerceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("E-Commerce REST API")
                        .description(
                                "University coursework e-commerce backend "
                                        + "for product, category, user, cart, "
                                        + "and order management.")
                        .version("1.0.0"));
    }

    @Bean
    public OpenApiCustomizer standardHttpErrorResponses() {
        return openApi -> openApi.getPaths().values().forEach(path ->
                path.readOperations().forEach(operation -> {
                    operation.getResponses().values().forEach(response -> {
                        if (response.getContent() != null) {
                            MediaType unspecified =
                                    response.getContent().remove("*/*");
                            if (unspecified != null) {
                                response.getContent().addMediaType(
                                        "application/json",
                                        unspecified);
                            }
                        }
                    });
                    operation.getResponses().addApiResponse(
                            "405",
                            errorResponse(
                                    "HTTP method is not supported. The Allow header lists supported methods.")
                                    .addHeaderObject(
                                            "Allow",
                                            new Header()
                                                    .description("Supported HTTP methods.")
                                                    .schema(new StringSchema()))
                    );
                    if (operation.getRequestBody() != null) {
                        operation.getResponses().addApiResponse(
                                "415",
                                errorResponse(
                                        "Request content type is not supported. The Accept header lists supported media types.")
                                        .addHeaderObject(
                                                "Accept",
                                                new Header()
                                                        .description("Supported request media types.")
                                                        .schema(new StringSchema()))
                        );
                    }
                })
        );
    }

    private ApiResponse errorResponse(String description) {
        return new ApiResponse()
                .description(description)
                .content(new Content().addMediaType(
                        "application/json",
                        new MediaType().schema(
                                new io.swagger.v3.oas.models.media.Schema<>()
                                        .$ref("#/components/schemas/ErrorResponse")
                        )
                ));
    }
}
