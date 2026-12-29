using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AunjaiOS.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLedgerCategoryColor : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "color",
                table: "ledger_categories",
                type: "character varying(10)",
                maxLength: 10,
                nullable: false,
                defaultValue: "Gray");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "color",
                table: "ledger_categories");
        }
    }
}
