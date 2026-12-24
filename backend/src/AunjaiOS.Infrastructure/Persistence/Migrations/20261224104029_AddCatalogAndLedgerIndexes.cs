using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AunjaiOS.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddCatalogAndLedgerIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_ledger_items_category_id",
                table: "ledger_items");

            migrationBuilder.CreateIndex(
                name: "ix_services_code",
                table: "services",
                column: "code",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "ix_ledger_items_category_id_name",
                table: "ledger_items",
                columns: new[] { "category_id", "name" },
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "ix_ledger_categories_name",
                table: "ledger_categories",
                column: "name",
                unique: true,
                filter: "is_deleted = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_services_code",
                table: "services");

            migrationBuilder.DropIndex(
                name: "ix_ledger_items_category_id_name",
                table: "ledger_items");

            migrationBuilder.DropIndex(
                name: "ix_ledger_categories_name",
                table: "ledger_categories");

            migrationBuilder.CreateIndex(
                name: "ix_ledger_items_category_id",
                table: "ledger_items",
                column: "category_id");
        }
    }
}
