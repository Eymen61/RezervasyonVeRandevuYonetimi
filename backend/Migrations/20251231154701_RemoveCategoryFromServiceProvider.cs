using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace rezervasyonapi.Migrations
{
    /// <inheritdoc />
    public partial class RemoveCategoryFromServiceProvider : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Category",
                table: "Users");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Category",
                table: "Users",
                type: "nvarchar(max)",
                nullable: true);
        }
    }
}
