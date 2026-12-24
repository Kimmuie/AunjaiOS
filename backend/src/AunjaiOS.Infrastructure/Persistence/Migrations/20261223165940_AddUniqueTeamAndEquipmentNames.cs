using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AunjaiOS.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddUniqueTeamAndEquipmentNames : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "ix_teams_team_name",
                table: "teams",
                column: "team_name",
                unique: true,
                filter: "is_deleted = false");

            migrationBuilder.CreateIndex(
                name: "ix_equipment_items_name",
                table: "equipment_items",
                column: "name",
                unique: true,
                filter: "is_deleted = false");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "ix_teams_team_name",
                table: "teams");

            migrationBuilder.DropIndex(
                name: "ix_equipment_items_name",
                table: "equipment_items");
        }
    }
}
