using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AunjaiOS.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLeadChanges : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "lead_change",
                table: "job_items",
                type: "jsonb",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "lead_change",
                table: "job_cost_adjustments",
                type: "jsonb",
                maxLength: 200,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "lead_change",
                table: "job_items");

            migrationBuilder.DropColumn(
                name: "lead_change",
                table: "job_cost_adjustments");
        }
    }
}
